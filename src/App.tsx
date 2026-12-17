import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLearner } from './account'
import { stopSpeech } from './audio'
import { Auth, Leagues, Profile } from './Community'
import { LessonView, Results } from './Lesson'
import { CourseOverview, Guide, LessonInfo, Path, Treasure } from './Path'
import { Practice } from './practice'
import { complete, daily, dateKey, type Result } from './progress'
import { About, Hearts, More, Settings, Setup, Shop, Streak } from './Settings'
import { Missions, Shell } from './Shell'
import { chime, type Session } from './study'
import { AppContext, type Overlay, type Page, pages } from './ui'

const Conversation = lazy(() => import('./conversation').then(m => ({ default: m.Conversation })))
function PopUp({ content }: { content: Overlay }) {
  if (typeof content === 'string') {
    const Component = { more: More, hearts: Hearts, streak: Streak, about: About, auth: Auth, setup: Setup, course: CourseOverview }[content]
    return <Component/>
  }
  if ('guide' in content) return <Guide unit={content.guide}/>
  if ('chest' in content) return <Treasure unit={content.chest}/>
  return <LessonInfo lesson={content.lesson}/>
}

function pageFromUrl() {
  const route = location.hash.slice(1).split('?')[0]
  return pages.find(p => p === route) ?? 'lernen'
}
type Active = Session | { conversation: number } | { result: Result; xp: number; gems: number }
export function App() {
  const learner = useLearner()
  const { p, update } = learner
  const [page, setPage] = useState<Page>(pageFromUrl)
  const [target, setTarget] = useState<{ unit: number | null }>({ unit: null })
  const [modal, open] = useState<Overlay | null>(null)
  const [activity, setActivity] = useState<Active | null>(null)
  const [message, toast] = useState('')
  const reminded = useRef('')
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
    if ('exercises' in session && !session.exercises.length) return toast('Keine Übungen verfügbar.')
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
    setActivity({ result, xp: after.xp - p.xp, gems: after.gems - p.gems })
    window.scrollTo(0, 0)
  }
  function exit() {
    if (activity && 'result' in activity && activity.result.mode === 'placement') go('lernen')
    else show(page)
  }
  useEffect(() => {
    const pop = () => show(pageFromUrl())
    const failed = () => toast('Audio nicht verfügbar. Du kannst den Text mitlesen.')
    window.addEventListener('popstate', pop)
    window.addEventListener('parlino:speech-error', failed)
    return () => {
      window.removeEventListener('popstate', pop)
      window.removeEventListener('parlino:speech-error', failed)
    }
  }, [])
  useEffect(() => {
    if (!message) return
    const id = window.setTimeout(() => toast(''), 3200)
    return () => window.clearTimeout(id)
  }, [message])
  useEffect(() => {
    if (!p.settings.reminder) return
    const id = window.setInterval(() => {
      if (reminded.current !== dateKey() && !daily(p).lessons && p.settings.reminder === new Date().toTimeString().slice(0,5)) {
        reminded.current = dateKey()
        toast('Zeit für Italienisch! Pino wartet auf dich.')
        if (p.settings.sound) chime('right')
      }
    }, 15_000)
    return () => window.clearInterval(id)
  }, [p])
  const screens = {
    lernen: <Path target={target}/>, ranglisten: <Leagues/>, missionen: <Missions/>, shop: <Shop/>,
    profil: <Profile/>, einstellungen: <Settings key={learner.username}/>,
    ueben: <Practice p={p} update={update} study={(title, exercises, mode = 'practice') =>
      start({ title, exercises, mode, id: 'practice' })} onTalk={() => start({ conversation: Date.now() })}/>,
  }
  return <AppContext.Provider value={{ ...learner, go, jump, open, start, toast }}>
    <Suspense fallback={<div className="center" role="status">Dialoge werden geladen …</div>}>
    {!activity ? <Shell page={page}>{screens[page]}</Shell> :
      'result' in activity ? <Results {...activity} exit={exit}/> :
        'conversation' in activity ? <Conversation sound={p.settings.autoSpeak} onExit={exit}
          onComplete={(correct, attempts) => finish({
            id: 'talk', correct, attempts, mode: 'talk', seconds: Math.round((Date.now() - activity.conversation) / 1000),
            reviewed: [], missed: [],
          })}/> : <LessonView session={activity} exit={exit} finish={finish}/>}
    </Suspense>
    {modal && <PopUp content={modal}/>}
    {message && <div className="toast" role="status">{message}</div>}
  </AppContext.Provider>
}
