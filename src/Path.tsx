import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, BookOpen, BookOpenText, Check, ChevronRight, Dumbbell, Headphones, LockKeyhole, MessagesSquare, Trophy } from 'lucide-react'
import { Art, flags } from './Art'
import { courseIds, languages } from './course'
import type { Course, Lesson, Unit } from './course/types'
import { speak } from './audio'
import { messages, type Messages } from './i18n'
import type { Language } from './lang'
import { chest, courseOf, type CourseProgress } from './progress'
import { chime, lessonTasks, shuffle, type Session } from './study'
import { Dialog, useApp, Voice } from './ui'
import './path.css'

const stops = [0, -12, -18, -10, 5, 16, 12]
const colors = ['#f36604', '#00826d', '#1479b3', '#c63846', '#346bbf']
/** Illustrations along the path. The first one of each set is tall. */
const scenes: Record<Language, string[]> = {
  it: ['pisa', 'cafe', 'rome', 'moped', 'venice'],
  de: ['de-cathedral', 'de-bakery', 'de-gate', 'de-bike', 'de-castle'],
  en: ['en-liberty', 'en-diner', 'en-bridge', 'en-taxi', 'en-canyon'],
  es: ['es-angel', 'es-tacos', 'es-pyramid', 'es-boat', 'es-cactus'],
}
const poses = ['pino', 'read', 'listen']
const glyphs = { headphones: Headphones, talk: MessagesSquare, trophy: Trophy, book: BookOpen, practice: Dumbbell }

function StepIcon({ icon }: Pick<Lesson, 'icon'>) {
  if (icon === 'star') return <Art name="star" size={40}/>
  const Glyph = glyphs[icon]
  return <Glyph size={35} strokeWidth={3.4} />
}

/** A test over the units before `before`; passing at 80 % unlocks them. */
export function placement(course: Course, state: CourseProgress, before: number, t: Messages): Session | null {
  const skip = course.units.slice(0, before).flatMap(u => u.lessons).filter(l => !state.done.includes(l.id))
  const pool = skip.flatMap(lessonTasks).filter(e => ['gap', 'bank', 'choice', 'type'].includes(e.kind))
  const questions = shuffle(pool).slice(0, 10)
  return questions.length ? { course: course.id, mode: 'placement', title: t.path.placement, exercises: questions,
    id: `test-${before}`, skip: skip.map(l => l.id) } : null
}

function Section({ unit, index, next }: { unit: Unit; index: number; next?: string }) {
  const { p, open, start, course, t } = useApp()
  const c = courseOf(p, course.id)
  const items: (Lesson | null)[] = [...unit.lessons]
  items.splice(3, 0, null)
  const opened = c.chests.includes(unit.id)
  const available = unit.lessons.slice(0, 3).every(l => c.done.includes(l.id))
  const color = colors[index % colors.length]
  const phrase = course.sayings[index % course.sayings.length]
  const art = scenes[course.to]
  return <section className={`path-unit ${color === colors[0] ? 'sunny' : ''}`} id={`unit-${index}`} aria-label={t.path.region(index + 1, unit.title)}
    style={{ '--unit': color } as CSSProperties}>
    <div className="banner-holder">
      <div className="unit-banner">
        <button className="unit-switch" onClick={() => open('course')} aria-label={t.path.overview}>
          <span><ArrowLeft size={20} strokeWidth={3}/>{t.path.unit(index + 1)}</span>
          {index === 0 ? <h1>{unit.title}</h1> : <h2>{unit.title}</h2>}
        </button>
        <button className="guide" aria-label={t.path.guide} onClick={() => open({ guide: unit })}>
          <BookOpenText size={25} strokeWidth={2.6}/><span>{t.path.guide}</span>
        </button>
      </div>
    </div>
    <div className="trail">
      <button className="friend" onClick={() => speak(phrase)} aria-label={t.path.hear(phrase)}>
        <strong lang={course.to}>{phrase}</strong>
        <img src={`/${poses[index % poses.length]}.webp`} alt="" loading={index > 0 ? 'lazy' : 'eager'}/>
      </button>
      <img className={'landmark ' + (index % art.length === 0 ? 'tall' : '')} src={`/${art[index % art.length]}.webp`} alt=""
        loading={index > 0 ? 'lazy' : 'eager'}/>
      {items.map((lesson, i) => {
        const pos = { left: `${50 + stops[i]}%` }
        if (!lesson) return <div className="step" key="chest" style={pos}>
          <button aria-label={opened ? t.path.chestOpened : t.path.chest} onClick={() => open({ chest: unit })}
            className={`treasure ${available ? 'ready' : ''} ${opened ? 'opened' : ''}`}>
            <Art name="chest" size={84}/>
            {opened && <Check size={22} strokeWidth={4}/>}
          </button>
        </div>
        const active = lesson.id === next
        const done = c.done.includes(lesson.id)
        const gold = c.mastered.includes(lesson.id)
        const state = active ? 'start' : done ? 'done' : 'locked'
        return <div className={`step ${active ? 'current' : done ? 'done' : 'locked'} ${gold ? 'gold' : ''} ${i > 0 ? 'later' : ''}`}
          style={pos} key={lesson.id}>
          <button className="step-hit" title={lesson.title} aria-label={`${t.path.state[state]}: ${lesson.title}`}
            aria-current={active ? 'step' : undefined}
            onClick={() => active ? start({ course: course.id, title: lesson.title, id: lesson.id, mode: 'path', exercises: lessonTasks(lesson) }) : open({ lesson })}>
            {active && <span className="start-sign">{c.done.length ? t.path.continue : t.path.start}</span>}
            <span className="disk">{done ? gold ? <Trophy size={37} strokeWidth={3}/> : <Check size={40} strokeWidth={4.5}/> : <StepIcon icon={lesson.icon}/>}</span>
          </button>
        </div>
      })}
    </div>
  </section>
}

export function Path({ target }: { target: { unit: number | null } }) {
  const { p, course, t } = useApp()
  const c = courseOf(p, course.id)
  const next = course.units.flatMap(u => u.lessons).find(l => !c.done.includes(l.id))
  const path = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (target.unit !== null) document.getElementById(`unit-${target.unit}`)?.scrollIntoView({ block: 'start' })
    else {
      const node = path.current?.querySelector('.current')
      if (node && node.getBoundingClientRect().top > window.innerHeight * .65) node.scrollIntoView({ block: 'center' })
    }
  }, [target, next?.id])
  return <div ref={path}>
    {!next && <div className="panel row course-complete">
      <Art name="cup" size={54}/><p><b>{t.path.complete}</b><br/>{t.path.completeText}</p>
    </div>}
    {course.units.map((unit, index) => <Section key={unit.id} unit={unit} index={index} next={next?.id}/>)}
  </div>
}

export function CourseOverview() {
  const { p, jump, open, start, course, t, switchCourse } = useApp()
  const c = courseOf(p, course.id)
  const current = course.units.findIndex(u => u.lessons.some(l => !c.done.includes(l.id)))
  const test = (before: number) => {
    const session = placement(course, c, before, t)
    if (session) start(session)
  }
  const others = courseIds.filter(id => id !== course.id)
  return <Dialog title={t.path.yourCourse} close={() => open(null)} wide>
    <div className="row"><Art name={flags[course.to]} size={48}/><p>{t.course.route(course.to)}<br/><span className="sub">{t.course.level}</span></p></div>
    <div>{course.units.map((unit, index) => {
      const n = unit.lessons.filter(l => c.done.includes(l.id)).length
      const locked = current !== -1 && index > current
      return <div key={unit.id} className="course-option">
        <button className="list-item" onClick={() => jump(index)}>
          <span className={`unit-number ${index % colors.length ? '' : 'sunny'}`} style={{ background: colors[index % colors.length] }}>{index + 1}</span>
          <div>{unit.title}<p className="sub"><small>{t.path.lessons(n, unit.lessons.length)}</small></p></div>
          {locked ? <LockKeyhole size={20}/> : <ChevronRight/>}
        </button>
        {locked && <button className="link" onClick={() => test(index)}>{t.path.skipHere}</button>}
      </div>
    })}</div>
    <p className="sub">{t.path.skipText}</p>
    <button className="secondary" onClick={() => open('setup')}>{t.path.setGoal}</button>
    <h3>{t.path.courses}</h3>
    <div className="course-list">{others.map(id => <CourseChoice key={id} id={id} started={!!p.courses[id]} choose={() => switchCourse(id)}/>)}</div>
  </Dialog>
}

/** A course labelled in its own interface language, e.g. "Spanish · for English speakers". */
export function CourseChoice({ id, choose, started = false, current = false }: {
  id: string; choose: () => void; started?: boolean; current?: boolean
}) {
  const { from, to } = languages(id)
  const m = messages[from]
  return <button className="list-item course-choice" lang={from} aria-pressed={current} onClick={choose}>
    <Art name={flags[to]} size={40}/>
    <div><b>{m.names[to]}</b><p className="sub"><small>{m.course.audience}</small></p></div>
    {started && <Check size={20} aria-hidden/>}<ChevronRight aria-hidden/>
  </button>
}

export function Guide({ unit }: { unit: Unit }) {
  const { open, course, t } = useApp()
  return <Dialog title={unit.title} wide close={() => open(null)}>
    {unit.tips.map(tip => <section className="guide-tip" key={tip.title}><h3>{tip.title}</h3><p>{tip.text}</p></section>)}
    <h3>{t.path.words}</h3>
    <div>{unit.words.map(w => <div className="list-item" key={w.phrase}>
      <Voice text={w.phrase}/><div><b lang={course.to}>{w.phrase}</b><p className="sub">{w.meaning}</p></div>
    </div>)}</div>
    <button className="primary" onClick={() => open(null)}>{t.path.toPath}</button>
  </Dialog>
}

export function LessonInfo({ lesson }: { lesson: Lesson }) {
  const { p, open, start, jump, course, t } = useApp()
  const c = courseOf(p, course.id)
  const unit = course.units.findIndex(u => u.lessons.includes(lesson))
  const current = course.units.findIndex(u => u.lessons.some(l => !c.done.includes(l.id)))
  const exercises = lessonTasks(lesson)
  const done = c.done.includes(lesson.id)
  const test = placement(course, c, unit, t)
  return <Dialog title={lesson.title} close={() => open(null)}>
    {done ? <>
      <p>{t.path.review}</p>
      <button className="primary" onClick={() => start({ course: course.id, title: lesson.title, id: lesson.id, mode: 'practice', exercises })}>{t.path.repeat}</button>
      <button className="secondary" onClick={() => start({ course: course.id, title: lesson.title, id: lesson.id, mode: 'legend',
        exercises: shuffle(exercises.map(e => e.kind === 'bank' ? { ...e, kind: 'type' as const } : e)) })}><Art name="cup" size={24}/>{t.path.gold}</button>
    </> : <>
      <p>{t.path.locked}</p>
      <button className="primary" onClick={() => jump(current)}>{t.path.current}</button>
      {unit > current && test && <button className="secondary" onClick={() => start(test)}>{t.path.test}</button>}
    </>}
  </Dialog>
}

export function Treasure({ unit }: { unit: Unit }) {
  const { p, update, open, toast, course, t } = useApp()
  const c = courseOf(p, course.id)
  const unlocked = unit.lessons.slice(0, 3).every(l => c.done.includes(l.id))
  const [opening, setOpening] = useState(false)
  const opened = c.chests.includes(unit.id) && !opening
  return <Dialog title={t.path.chest} close={() => open(null)}>
    <div className={`treasure-info ${opening ? 'opening' : ''}`} aria-hidden>
      <Art name="chest" size={104}/>
      {opening && <div className="burst">{[0, 1, 2, 3, 4, 5].map(i => <Art key={i} name="gem" size={26}/>)}</div>}
    </div>
    <p className="center" role="status">{opening ? t.common.gemsEarned(25) : opened ? t.path.chestDone : unlocked ? t.path.chestReady : t.path.chestTodo}</p>
    <button className="primary" onClick={() => {
      if (opening) return open(null)
      if (unlocked && !opened) {
        update(state => chest(state, course.id, unit.id))
        if (p.settings.sound) chime('win')
        setOpening(true)
        toast(t.common.gemsEarned(25))
      } else open(null)
    }}>{opening ? t.path.collect : unlocked && !opened ? t.path.open : t.path.ok}</button>
  </Dialog>
}
