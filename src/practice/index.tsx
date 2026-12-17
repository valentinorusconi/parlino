import { useRef, useState } from 'react'
import {
  ArrowLeft, BookOpen, Check, ChevronRight, CircleCheck, Languages, MessagesSquare,
  RotateCcw, Timer, type LucideIcon,
} from 'lucide-react'
import { stopSpeech } from '../audio'
import type { Course } from '../course/types'
import type { Messages } from '../i18n'
import type { CourseProgress, Progress, Update } from '../progress'
import type { Task } from '../study'
import { deck, plan, type Deck, type Study, type Word } from './practice'
import { Vocabulary } from './Vocabulary'
import './practice.css'

interface PracticeProps {
  p: Progress
  state: CourseProgress
  update: Update
  course: Course
  t: Messages
  study: Study
  onTalk: () => void
}

type Page = 'home' | 'words' | 'stories' | 'timed'

export function Practice({ p, state, update, course, t, study, onTalk }: PracticeProps) {
  const [page, setPage] = useState<Page>('home')
  const [cards, setCards] = useState<Word[] | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const d = deck(course)

  function open(next: Page, chosen: Word[] | null = null) {
    stopSpeech()
    setCards(chosen)
    setPage(next)
    heading.current?.focus()
  }

  return (
    <div className="practice-center">
      <header className="practice-head">
        <h1 ref={heading} tabIndex={-1}>{t.practice.title}</h1>
        {page !== 'home' &&
          <button className="practice-back" onClick={() => open(cards ? 'words' : 'home')}>
            <ArrowLeft size={20} aria-hidden /> {cards ? t.practice.words : t.practice.back}
          </button>}
      </header>
      {page === 'home' && <Home p={p} state={state} d={d} t={t} study={study} onTalk={onTalk} open={open} />}
      {page === 'words' && <Vocabulary state={state} update={update} study={study} d={d} t={t} cards={cards}
        play={chosen => open('words', chosen)} />}
      {page === 'stories' && <Stories state={state} d={d} t={t} study={study} />}
      {page === 'timed' && <Timed matches={plan(d, state).match} t={t} study={study} />}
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

function Home({ p, state, d, t, study, onTalk, open }: {
  p: Progress; state: CourseProgress; d: Deck; t: Messages; study: Study; onTalk: () => void; open: (page: Page) => void
}) {
  const { mix, due, mistakes, retry, listen, speak } = plan(d, state)
  const refill = p.hearts < 5
  const fresh = !state.done.length && !mistakes.length && !Object.keys(state.review).length
  let prompt = fresh ? t.practice.fresh(d.course.to) : t.practice.refresh(mix.length)
  if (due.length) {
    const extra = mix.length - due.length
    prompt = t.practice.due(due.length)
    if (extra > 0) prompt += t.practice.extra(extra)
    if (extra < 0) prompt += t.practice.first(mix.length)
  }
  return (
    <>
      <section className="practice-box practice-feature">
        <div>
          <h2>{refill ? t.practice.refill : t.practice.round}</h2>
          <p>{prompt}</p>
        </div>
        <img src={refill ? '/heart.webp' : '/read.webp'} alt="" />
        <button className="primary" onClick={() => study(t.practice.round, mix, 'practice')}>
          {t.practice.start}
        </button>
      </section>
      <section className="practice-stack">
        <h2>{t.practice.focus}</h2>
        <div className="practice-split">
          <button className="practice-box practice-skill" onClick={() => study(t.practice.listening, listen, 'practice')}>
            <img src="/listen.webp" alt="" />
            <span><strong>{t.practice.listening}</strong><small>{t.practice.tasks(listen.length)}</small></span>
          </button>
          <button className="practice-box practice-skill" onClick={() => study(t.practice.speaking, speak, 'practice')}>
            <img src="/pino.webp" alt="" />
            <span><strong>{t.practice.speaking}</strong><small>{t.practice.tasks(speak.length)}</small></span>
          </button>
        </div>
        <div className="practice-box practice-list">
          {mistakes.length
            ? <Row icon={RotateCcw} title={t.practice.mistakes}
              hint={t.practice.mistakesHint(mistakes.length, retry.length)}
              onClick={() => study(t.practice.mistakes, retry, 'practice')} />
            : <div className="practice-row practice-clear">
              <CircleCheck size={26} aria-hidden /> {t.practice.clear}
            </div>}
          <Row icon={Languages} title={t.practice.words} hint={t.practice.wordsHint} onClick={() => open('words')} />
          <Row icon={BookOpen} title={t.practice.stories} hint={t.practice.storiesHint} onClick={() => open('stories')} />
          <Row icon={MessagesSquare} title={t.practice.talks} hint={t.practice.talksHint} onClick={onTalk} />
          <Row icon={Timer} title={t.practice.timed} hint={t.practice.timedHint} onClick={() => open('timed')} />
        </div>
      </section>
    </>
  )
}

function Stories({ state, d, t, study }: { state: CourseProgress; d: Deck; t: Messages; study: Study }) {
  return (
    <section className="practice-stack">
      <h2>{t.practice.stories}</h2>
      <p>{t.practice.storiesText}</p>
      <div className="practice-box practice-list">
        {d.stories.map(story =>
          <Row key={story.id} icon={state.done.includes(story.id) ? CircleCheck : BookOpen}
            title={story.title} hint={story.unit} onClick={() => study(story.title, story.exercises, 'practice')} />)}
      </div>
    </section>
  )
}

function Timed({ matches, t, study }: { matches: Task[]; t: Messages; study: Study }) {
  const [size, setSize] = useState(5)
  const tasks = matches.slice(0, size)
  const pairs = tasks.reduce((sum, task) => sum + (task.pairs?.length ?? 0), 0)
  return (
    <section className="practice-stack">
      <h2>{t.practice.timed}</h2>
      <p>{t.practice.timedText}</p>
      <div className="practice-split" role="group" aria-label={t.practice.rounds}>
        {[5, 8].map(n =>
          <button key={n} className="practice-box practice-option" aria-pressed={size === n}
            onClick={() => setSize(n)}>
            {size === n && <Check size={20} strokeWidth={3} aria-hidden />} {t.practice.roundCount(n)}
          </button>)}
      </div>
      <div className="practice-box practice-feature">
        <div aria-live="polite">
          <h3>{t.practice.pairs(pairs)}</h3>
          <p>{t.practice.clock}</p>
        </div>
        <img src="/win.webp" alt="" />
        <button className="primary" onClick={() => study(t.practice.timed, tasks, 'timed')}>
          {t.practice.play}
        </button>
      </div>
    </section>
  )
}
