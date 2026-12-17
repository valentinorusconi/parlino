import { useRef, useState } from 'react'
import {
  ArrowLeft, BookOpen, Check, ChevronRight, CircleCheck, Languages, MessagesSquare,
  RotateCcw, Timer, type LucideIcon,
} from 'lucide-react'
import { stopSpeech } from '../audio'
import type { Progress, Update } from '../progress'
import type { Task } from '../study'
import { plan, stories, type Study, type Word } from './practice'
import { Vocabulary } from './Vocabulary'
import './practice.css'

interface PracticeProps {
  p: Progress
  update: Update
  study: Study
  onTalk: () => void
}

type Page = 'home' | 'words' | 'stories' | 'timed'

export function Practice({ p, update, study, onTalk }: PracticeProps) {
  const [page, setPage] = useState<Page>('home')
  const [deck, setDeck] = useState<Word[] | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  function open(next: Page, cards: Word[] | null = null) {
    stopSpeech()
    setDeck(cards)
    setPage(next)
    heading.current?.focus()
  }

  return (
    <div className="practice-center">
      <header className="practice-head">
        <h1 ref={heading} tabIndex={-1}>Üben</h1>
        {page !== 'home' &&
          <button className="practice-back" onClick={() => open(deck ? 'words' : 'home')}>
            <ArrowLeft size={20} aria-hidden /> {deck ? 'Wortschatz' : 'Übersicht'}
          </button>}
      </header>
      {page === 'home' && <Home p={p} study={study} onTalk={onTalk} open={open} />}
      {page === 'words' && <Vocabulary p={p} update={update} study={study} deck={deck}
        play={cards => open('words', cards)} />}
      {page === 'stories' && <Stories p={p} study={study} />}
      {page === 'timed' && <Timed matches={plan(p).match} study={study} />}
    </div>
  )
}

function Row({ icon: Icon, title, hint, onClick }: {
  icon: LucideIcon; title: string; hint?: string; onClick: () => void
}) {
  return (
    <button className="practice-row" onClick={onClick}>
      <Icon className="practice-symbol" size={28} strokeWidth={2.5} aria-hidden />
      <span><strong>{title}</strong>{hint && <small>{hint}</small>}</span>
      <ChevronRight size={21} strokeWidth={3} aria-hidden />
    </button>
  )
}

function Home({ p, study, onTalk, open }: Omit<PracticeProps, 'update'> & { open: (page: Page) => void }) {
  const { mix, due, mistakes, retry, listen, speak } = plan(p)
  const refill = p.hearts < 5
  const fresh = !p.done.length && !mistakes.length && !Object.keys(p.review).length
  let prompt = fresh
    ? 'Begrüße Pino und verabschiede dich auf Italienisch.'
    : `Frische dein Italienisch mit ${mix.length} Aufgaben auf.`
  if (due.length) {
    const extra = mix.length - due.length
    prompt = due.length === 1 ? 'Eine Aufgabe ist wieder dran.' : `${due.length} Aufgaben sind wieder dran.`
    if (extra > 0) prompt += extra === 1 ? ' Dazu kommt eine weitere Übung.' : ` Dazu kommen ${extra} weitere Übungen.`
    if (extra < 0) prompt += ` Starte mit den ersten ${mix.length}.`
  }
  return (
    <>
      <section className="practice-box practice-feature">
        <div>
          <h2>{refill ? 'Hol dir ein Herz' : 'Deine Übungsrunde'}</h2>
          <p>{prompt}</p>
        </div>
        <img src={refill ? '/heart.webp' : '/read.webp'} alt="" />
        <button className="primary" onClick={() => study('Deine Übungsrunde', mix, 'practice')}>
          Runde starten
        </button>
      </section>
      <section className="practice-stack">
        <h2>Gezielt üben</h2>
        <div className="practice-split">
          <button className="practice-box practice-skill" onClick={() => study('Hören', listen, 'practice')}>
            <img src="/listen.webp" alt="" />
            <span><strong>Hören</strong><small>{listen.length} Aufgaben</small></span>
          </button>
          <button className="practice-box practice-skill" onClick={() => study('Sprechen', speak, 'practice')}>
            <img src="/pino.webp" alt="" />
            <span><strong>Sprechen</strong><small>{speak.length} Aufgaben</small></span>
          </button>
        </div>
        <div className="practice-box practice-list">
          {mistakes.length
            ? <Row icon={RotateCcw} title="Fehler verbessern"
              hint={`${mistakes.length} Fehler · ${retry.length} Aufgaben pro Runde`}
              onClick={() => study('Fehler verbessern', retry, 'practice')} />
            : <div className="practice-row practice-clear">
              <CircleCheck size={26} aria-hidden /> Keine offenen Fehler
            </div>}
          <Row icon={Languages} title="Wortschatz" hint="Karteikarten und Favoriten" onClick={() => open('words')} />
          <Row icon={BookOpen} title="Geschichten" hint="Mit Pino lesen" onClick={() => open('stories')} />
          <Row icon={MessagesSquare} title="Dialoge" hint="Gespräche im Alltag" onClick={onTalk} />
          <Row icon={Timer} title="Paare auf Zeit" hint="Wörter zuordnen" onClick={() => open('timed')} />
        </div>
      </section>
    </>
  )
}

function Stories({ p, study }: { p: Progress; study: Study }) {
  return (
    <section className="practice-stack">
      <h2>Geschichten</h2>
      <p>Wähle eine Geschichte aus, lies mit und beantworte die Fragen.</p>
      <div className="practice-box practice-list">
        {stories.map(story =>
          <Row key={story.id} icon={p.done.includes(story.id) ? CircleCheck : BookOpen}
            title={story.title} hint={story.unit} onClick={() => study(story.title, story.exercises, 'practice')} />)}
      </div>
    </section>
  )
}

function Timed({ matches, study }: { matches: Task[]; study: Study }) {
  const [size, setSize] = useState(5)
  const tasks = matches.slice(0, size)
  const pairs = tasks.reduce((sum, task) => sum + (task.pairs?.length ?? 0), 0)
  return (
    <section className="practice-stack">
      <h2>Paare auf Zeit</h2>
      <p>Finde zu jedem italienischen Ausdruck die deutsche Übersetzung, bevor die Zeit abläuft.</p>
      <div className="practice-split" role="group" aria-label="Anzahl der Runden">
        {[5, 8].map(n =>
          <button key={n} className="practice-box practice-option" aria-pressed={size === n}
            onClick={() => setSize(n)}>
            {size === n && <Check size={20} strokeWidth={3} aria-hidden />} {n} Runden
          </button>)}
      </div>
      <div className="practice-box practice-feature">
        <div aria-live="polite">
          <h3>{pairs} Wortpaare</h3>
          <p>Die Zeit läuft, sobald du startest.</p>
        </div>
        <img src="/win.webp" alt="" />
        <button className="primary" onClick={() => study('Paare auf Zeit', tasks, 'timed')}>
          Zeitspiel starten
        </button>
      </div>
    </section>
  )
}
