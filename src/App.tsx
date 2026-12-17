import { Component, lazy, startTransition, Suspense, use, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { useLearner, type Learner } from './account'
import { setApiLanguage } from './account/api'
import { selectVoice, stopSpeech } from './audio'
import { Auth, Leagues, Profile } from './Community'
import { courseIds, languages, loadCourse } from './course'
import { messages } from './i18n'
import { locales, preferredUi } from './lang'
import { LessonView, Results } from './Lesson'
import { savePrefs, warmCourse, onUpdate, applyUpdate } from './offline'
import { CourseOverview, Guide, LessonInfo, Path, placement, Treasure } from './Path'
import { Practice } from './practice'
import { complete, courseOf, daily, dateKey, type Result } from './progress'
import { markPracticed, updatePush } from './push'
import { Report } from './Report'
import { About, Hearts, More, Settings, Setup, Shop, Streak } from './Settings'
import { Missions, Shell } from './Shell'
import { chime, lessonTasks, type Session } from './study'
import { AppContext, type Overlay, type Page, pages } from './ui'
import { Welcome, type Begin } from './Welcome'

const Conversation = lazy(() => import('./conversation').then(m => ({ default: m.Conversation })))

function PopUp({ content }: { content: Overlay }) {
  if (typeof content === 'string') {
    const Component = { more: More, hearts: Hearts, streak: Streak, about: About, auth: Auth, setup: Setup, course: CourseOverview }[content]
    return <Component/>
  }
  if ('guide' in content) return <Guide unit={content.guide}/>
  if ('chest' in content) return <Treasure unit={content.chest}/>
  if ('report' in content) return <Report task={content.report} answer={content.answer}/>
  return <LessonInfo lesson={content.lesson}/>
}

function pageFromUrl() {
  const route = location.hash.slice(1).split('?')[0]
  return pages.find(p => p === route) ?? 'lernen'
}

/** Follows the system setting unless the learner picked light or dark. */
function useTheme(theme: 'system' | 'light' | 'dark') {
  // Before the browser paints, so a change never flashes the previous theme.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const paint = () => {
      const color = theme === 'dark' || theme === 'system' && dark.matches ? '#131f24' : '#ffffff'
      document.querySelectorAll('meta[name=theme-color]').forEach(meta => meta.setAttribute('content', color))
    }
    paint()
    dark.addEventListener('change', paint)
    return () => dark.removeEventListener('change', paint)
  }, [theme])
}

class Boundary extends Component<{ children: ReactNode; fallback: (retry: () => void) => ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback(() => this.setState({ failed: false })) : this.props.children }
}

/**
 * The course to show. Progress may name a course this version doesn't have (synced from
 * a newer version, or restored from another instance): show a close match without
 * changing the saved choice.
 */
function available(id: string) {
  if (courseIds.includes(id)) return id
  const from = (ui: string) => courseIds.find(c => languages(c).from === ui)
  return from(languages(id).from) ?? from(preferredUi()) ?? courseIds[0]
}

export function App() {
  const learner = useLearner()
  const { p } = learner
  const [begin, setBegin] = useState<Begin | null>(null)
  const [fresh, setFresh] = useState(false)
  useTheme(p.settings.theme)
  useEffect(() => onUpdate(() => setFresh(true)), [])
  const t = messages[p.welcomed ? languages(available(p.course)).from : preferredUi()]
  // Offered on every screen, also the welcome and error screens.
  const update = fresh && <div className="update" role="status">
    <span>{t.update.text}</span>
    <button className="link" onClick={() => applyUpdate()}>{t.update.reload}</button>
  </div>
  if (!p.welcomed) return <><Welcome learner={learner} done={setBegin}/>{update}</>
  return <>
    <Boundary fallback={retry => <main className="splash">
      <img src="/read.webp" alt=""/><p role="alert">{t.course.failed}</p>
      <button className="primary" onClick={retry}><RefreshCw size={20}/>{t.course.retry}</button>
    </main>}>
      <Suspense fallback={<main className="splash" aria-busy="true"><img src="/pino.webp" alt=""/><p>{t.course.loading}</p></main>}>
        <Main learner={learner} begin={begin} started={() => setBegin(null)}/>
      </Suspense>
    </Boundary>
    {update}
  </>
}

type Active = Session | { conversation: number } | { result: Result; xp: number; gems: number; streak: boolean }
function Main({ learner, begin, started }: { learner: Learner; begin: Begin | null; started: () => void }) {
  const { p, update } = learner
  const wanted = available(p.course)
  const [shown, setShown] = useState(wanted)
  const course = use(loadCourse(shown))
  const t = messages[course.from]
  const [page, setPage] = useState<Page>(pageFromUrl)
  const [target, setTarget] = useState<{ unit: number | null }>({ unit: null })
  const [modal, open] = useState<Overlay | null>(null)
  const [activity, setActivity] = useState<Active | null>(null)
  const [message, toast] = useState('')
  const reminded = useRef('')
  useEffect(() => {
    // Another tab or device switched the course: follow it, but never in the middle of an activity.
    if (wanted !== shown && !activity) startTransition(() => setShown(wanted))
  }, [wanted, shown, activity])
  function show(next: Page, index: number | null = null) {
    stopSpeech()
    open(null)
    toast('')
    setActivity(null)
    setTarget({ unit: index })
    setPage(next)
    window.scrollTo(0, 0)
  }
  function go(next: Page) {
    if (pageFromUrl() !== next) history.pushState(null, '', `#${next}`)
    show(next)
  }
  function jump(index: number) {
    if (page !== 'lernen') history.pushState(null, '', '#lernen')
    show('lernen', index)
  }
  function start(session: Session | { conversation: number }) {
    if ('exercises' in session && !session.exercises.length) return toast(t.errors.empty)
    stopSpeech()
    setActivity(session)
    open(null)
    toast('')
    window.scrollTo(0, 0)
  }
  function finish(result: Result) {
    stopSpeech()
    const now = Date.now()
    const after = complete(p, result, now)
    update(state => state === p ? after : complete(state, result, now))
    if (p.settings.sound) chime(result.passed === false ? 'wrong' : 'win')
    if (result.passed !== false) markPracticed()
    setActivity({ result, xp: after.xp - p.xp, gems: after.gems - p.gems, streak: after.streak > p.streak })
    window.scrollTo(0, 0)
  }
  function exit() {
    if (activity && 'result' in activity && activity.result.mode === 'placement') go('lernen')
    else show(page)
  }
  function switchCourse(id: string) {
    void loadCourse(id).then(next => {
      update(state => ({ ...state, course: id }))
      setShown(id)
      show('lernen')
      toast(messages[next.from].course.switched(next.to))
      void updatePush(p.settings.reminder, next.from).catch(() => {})
    }, () => toast(t.course.failed))
  }

  useEffect(() => {
    document.documentElement.lang = course.from
    document.title = t.course.title(course.to)
    setApiLanguage(course.from)
    selectVoice(course.id, locales[course.to])
    savePrefs({ title: t.reminder.title(course.to), body: t.reminder.body })
    warmCourse(course.id)
  }, [course, t])
  useEffect(() => {
    // The first lesson or the placement test chosen on the welcome screen.
    if (!begin) return
    started()
    const first = course.units[0].lessons[0]
    if (begin === 'lesson') start({ course: course.id, title: first.title, id: first.id, mode: 'path', exercises: lessonTasks(first) })
    else {
      const test = placement(course, courseOf(p, course.id), 2, t)
      if (test) start(test)
    }
  })
  useEffect(() => {
    const pop = () => show(pageFromUrl())
    const failed = () => toast(t.errors.audio)
    window.addEventListener('popstate', pop)
    window.addEventListener('parlino:speech-error', failed)
    return () => {
      window.removeEventListener('popstate', pop)
      window.removeEventListener('parlino:speech-error', failed)
    }
  }, [t])
  useEffect(() => {
    if (!message) return
    const id = window.setTimeout(() => toast(''), 3200)
    return () => window.clearTimeout(id)
  }, [message])
  useEffect(() => {
    if (!p.settings.reminder) return
    const id = window.setInterval(() => {
      if (reminded.current !== dateKey() && !daily(p).lessons && p.settings.reminder === new Date().toTimeString().slice(0, 5)) {
        reminded.current = dateKey()
        toast(t.reminder.toast(course.to))
        if (p.settings.sound) chime('right')
      }
    }, 15_000)
    return () => window.clearInterval(id)
  }, [p, t, course])
  const c = courseOf(p, course.id)
  const screens = {
    lernen: <Path target={target}/>, ranglisten: <Leagues/>, missionen: <Missions/>, shop: <Shop/>,
    profil: <Profile/>, einstellungen: <Settings key={learner.username}/>,
    ueben: <Practice p={p} state={c} update={update} course={course} t={t} study={(title, exercises, mode = 'practice') =>
      start({ course: course.id, title, exercises, mode, id: 'practice' })} onTalk={() => start({ conversation: Date.now() })}/>,
  }
  return <AppContext.Provider value={{ ...learner, course, t, go, jump, open, start, toast, switchCourse }}>
    <Suspense fallback={<div className="center" role="status">{t.talk.loading}</div>}>
      {!activity ? <Shell page={page}>{screens[page]}</Shell> :
        'result' in activity ? <Results {...activity} exit={exit}/> :
          'conversation' in activity ? <Conversation t={t} scenarios={course.talks} lang={course.to}
            sound={p.settings.autoSpeak} onExit={exit}
            onComplete={(correct, attempts) => finish({
              course: course.id, id: 'talk', correct, attempts, mode: 'talk',
              seconds: Math.round((Date.now() - activity.conversation) / 1000), reviewed: [], missed: [],
            })}/> : <LessonView session={activity} exit={exit} finish={finish}/>}
    </Suspense>
    {modal && <PopUp content={modal}/>}
    {message && <div className="toast" role="status">{message}</div>}
  </AppContext.Provider>
}
