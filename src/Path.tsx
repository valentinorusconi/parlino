import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { ArrowLeft, BookOpen, BookOpenText, Check, ChevronRight, Dumbbell, Headphones, LockKeyhole, MessagesSquare, Trophy } from 'lucide-react'
import { Art } from './Art'
import { course } from './course'
import type { Lesson, Unit } from './course/types'
import { speak } from './audio'
import { chime, lessonTasks, shuffle } from './study'
import { chest } from './progress'
import { Modal, useApp, Voice } from './ui'
import './path.css'

const stops = [0, -12, -18, -10, 5, 16, 12]
const colors = ['#f36604', '#00826d', '#1479b3', '#c63846', '#346bbf']
const places = ['pisa', 'cafe', 'rome', 'moped', 'venice']
const poses = ['pino', 'read', 'listen']
const sayings = ['Ciao!', 'Un caffè?', 'Salve!', 'Andiamo!', 'Bravo!', 'Ecco!', 'Dai!', 'Forza!']
const glyphs = { headphones: Headphones, talk: MessagesSquare, trophy: Trophy, book: BookOpen, practice: Dumbbell }
export const lessons = course.units.flatMap(u => u.lessons)

function StepIcon({ icon }: Pick<Lesson, 'icon'>) {
  if (icon === 'star') return <Art name="star" size={40}/>
  const Glyph = glyphs[icon]
  return <Glyph size={35} strokeWidth={3.4} />
}

function Section({ unit, index, next }: { unit: Unit; index: number; next?: string }) {
  const { p, open, start } = useApp()
  const items: (Lesson | null)[] = [...unit.lessons]
  items.splice(3, 0, null)
  const opened = p.chests.includes(unit.id)
  const available = unit.lessons.slice(0, 3).every(l => p.done.includes(l.id))
  const color = colors[index % colors.length]
  const phrase = sayings[index % sayings.length]
  return <section className={`path-unit ${color === colors[0] ? 'sunny' : ''}`} id={`unit-${index}`} aria-label={`Einheit ${index + 1}: ${unit.title}`}
    style={{ '--unit': color } as CSSProperties}>
    <div className="banner-holder">
      <div className="unit-banner">
        <button className="unit-switch" onClick={() => open('course')} aria-label="Kursübersicht öffnen">
          <span><ArrowLeft size={20} strokeWidth={3}/>Abschnitt 1, Einheit {index + 1}</span>
          {index === 0 ? <h1>{unit.title}</h1> : <h2>{unit.title}</h2>}
        </button>
        <button className="guide" aria-label="Leitfaden" onClick={() => open({ guide: unit })}>
          <BookOpenText size={25} strokeWidth={2.6}/><span>Leitfaden</span>
        </button>
      </div>
    </div>
    <div className="trail">
      <button className="friend" onClick={() => speak(phrase)} aria-label={`Pino anhören: ${phrase}`}>
        <strong lang="it">{phrase}</strong>
        <img src={`/${poses[index % poses.length]}.webp`} alt="" loading={index > 0 ? 'lazy' : 'eager'}/>
      </button>
      <img className={'landmark ' + (index % 5 === 0 ? 'pisa' : '')} src={`/${places[index % 5]}.webp`} alt="" loading={index > 0 ? 'lazy' : 'eager'}/>
      {items.map((lesson, i) => {
        const pos = { left: `${50 + stops[i]}%` }
        if (!lesson) return <div className="step" key="chest" style={pos}>
          <button aria-label={opened ? 'Schatztruhe geöffnet' : 'Schatztruhe'} onClick={() => open({ chest: unit })}
            className={`treasure ${available ? 'ready' : ''} ${opened ? 'opened' : ''}`}>
            <Art name="chest" size={84}/>
            {opened && <Check size={22} strokeWidth={4}/>}
          </button>
        </div>
        const active = lesson.id === next
        const done = p.done.includes(lesson.id)
        const gold = p.mastered.includes(lesson.id)
        return <div className={`step ${active ? 'current' : done ? 'done' : 'locked'} ${gold ? 'gold' : ''} ${i > 0 ? 'later' : ''}`}
          style={pos} key={lesson.id}>
          <button className="step-hit" title={lesson.title} aria-label={`${active ? 'Start' : done ? 'Wiederholen' : 'Gesperrt'}: ${lesson.title}`}
            aria-current={active ? 'step' : undefined}
            onClick={() => active ? start({ title: lesson.title, id: lesson.id, mode: 'path', exercises: lessonTasks(lesson) }) : open({ lesson })}>
            {active && <span className="start-sign">{p.done.length ? 'Weiter' : 'Start'}</span>}
            <span className="disk">{done ? gold ? <Trophy size={37} strokeWidth={3}/> : <Check size={40} strokeWidth={4.5}/> : <StepIcon icon={lesson.icon}/>}</span>
          </button>
        </div>
      })}
    </div>
  </section>
}

export function Path({ target }: { target: { unit: number | null } }) {
  const { p } = useApp()
  const next = lessons.find(l => !p.done.includes(l.id))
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
      <Art name="cup" size={54}/><p><b>Bravissimo!</b><br/>Alle Lektionen geschafft. Hol dir jetzt die goldenen Pokale!</p>
    </div>}
    {course.units.map((unit, index) => <Section key={unit.id} unit={unit} index={index} next={next?.id}/>)}
  </div>
}

function usePlacement() {
  const { start, p } = useApp()
  return (before: number) => {
    const skip = course.units.slice(0, before).flatMap(u => u.lessons).filter(l => !p.done.includes(l.id))
    const pool = skip.flatMap(lessonTasks).filter(e => ['gap', 'bank', 'choice', 'type'].includes(e.kind))
    const questions = shuffle(pool).slice(0, 10)
    if (questions.length) start({ mode: 'placement', title: 'Einstufungstest', exercises: questions,
      id: `test-${before}`, skip: skip.map(l => l.id) })
  }
}
export function CourseOverview() {
  const { p, jump, open } = useApp()
  const test = usePlacement()
  const current = course.units.findIndex(u => u.lessons.some(l => !p.done.includes(l.id)))
  return <Modal title="Dein Italienischkurs" close={() => open(null)} wide>
    <div className="row"><Art name="flag" size={48}/><p>Deutsch → Italienisch<br/><span className="sub">Abschnitt 1 · A1 für Einsteiger</span></p></div>
    <div>{course.units.map((unit, index) => {
      const n = unit.lessons.filter(l => p.done.includes(l.id)).length
      const locked = current !== -1 && index > current
      return <div key={unit.id} className="course-option">
        <button className="list-item" onClick={() => jump(index)}>
          <span className="unit-number" style={{ background: colors[index % colors.length] }}>{index + 1}</span>
          <div>{unit.title}<p className="sub"><small>{n} von {unit.lessons.length} Lektionen</small></p></div>
          {locked ? <LockKeyhole size={20}/> : <ChevronRight/>}
        </button>
        {locked && <button className="link" onClick={() => test(index)}>Hier einsteigen</button>}
      </div>
    })}</div>
    <p className="sub">Schon Vorkenntnisse? Mit mindestens 80 % im Einstufungstest kannst du direkt in eine spätere Einheit einsteigen.</p>
    <button className="secondary" onClick={() => open('setup')}>Lernziel festlegen</button>
  </Modal>
}
export function Guide({ unit }: { unit: Unit }) {
  const { open } = useApp()
  return <Modal title={unit.title} wide close={() => open(null)}>
    {unit.tips.map(tip => <section className="guide-tip" key={tip.title}><h3>{tip.title}</h3><p>{tip.text}</p></section>)}
    <h3>Wörter und Sätze</h3>
    <div>{unit.words.map(w => <div className="list-item" key={w.it}>
      <Voice text={w.it}/><div><b lang="it">{w.it}</b><p className="sub">{w.de}</p></div>
    </div>)}</div>
    <button className="primary" onClick={() => open(null)}>Zum Lernpfad</button>
  </Modal>
}
export function LessonInfo({ lesson }: { lesson: Lesson }) {
  const { p, open, start, jump } = useApp()
  const test = usePlacement()
  const unit = course.units.findIndex(u => u.lessons.includes(lesson))
  const current = course.units.findIndex(u => u.lessons.some(l => !p.done.includes(l.id)))
  const exercises = lessonTasks(lesson)
  const done = p.done.includes(lesson.id)
  return <Modal title={lesson.title} close={() => open(null)}>
    {done ? <>
      <p>Festige dein Wissen oder versuche die Goldstufe. Dafür brauchst du eine fehlerfreie Runde ohne Tipps.</p>
      <button className="primary" onClick={() => start({ title: lesson.title, id: lesson.id, mode: 'practice', exercises })}>Wiederholen</button>
      <button className="secondary" onClick={() => start({ title: lesson.title, id: lesson.id, mode: 'legend',
        exercises: shuffle(exercises.map(e => e.kind === 'bank' ? { ...e, kind: 'type' as const } : e)) })}><Art name="cup" size={24}/>Goldstufe</button>
    </> : <>
      <p>Schließe zuerst die vorherigen Lektionen ab, um diese Lektion freizuschalten.</p>
      <button className="primary" onClick={() => jump(current)}>Zur aktuellen Einheit</button>
      {unit > current && <button className="secondary" onClick={() => test(unit)}>Einstufungstest · 80 % nötig</button>}
    </>}
  </Modal>
}
export function Treasure({ unit }: { unit: Unit }) {
  const { p, update, open, toast } = useApp()
  const unlocked = unit.lessons.slice(0, 3).every(l => p.done.includes(l.id))
  const opened = p.chests.includes(unit.id)
  return <Modal title="Schatztruhe" close={() => open(null)}>
    <div className="treasure-info"><Art name="chest" size={104}/></div>
    <p className="center">{opened ? 'Du hast die 25 Edelsteine schon eingesammelt.' : unlocked
      ? 'Gut gemacht! Deine Belohnung wartet auf dich.' : 'Schließe die ersten drei Lektionen dieser Einheit ab und hol dir 25 Edelsteine.'}</p>
    <button className="primary" onClick={() => {
      if (unlocked && !opened) {
        update(p => chest(p, unit.id))
        if (p.settings.sound) chime('win')
        toast('+25 Edelsteine')
      }
      open(null)
    }}>{unlocked && !opened ? 'Öffnen' : 'Alles klar'}</button>
  </Modal>
}
