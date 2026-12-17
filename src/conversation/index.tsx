import { useLayoutEffect, useRef, useState } from 'react'
import {
  Apple, ArrowRight, BedDouble, CalendarDays, Check, ChevronRight, CircleCheck, CircleX,
  Coffee, House, Keyboard, Languages, Lightbulb, ListChecks, MapPin, Phone, RotateCcw, Send, ShoppingBag,
  Stethoscope, TrainFront, Turtle, Users, UtensilsCrossed, Volume2, X,
} from 'lucide-react'
import { speak } from '../audio'
import type { Pair, Scenario, TalkIcon, Turn } from '../course/types'
import type { Messages } from '../i18n'
import type { Language } from '../lang'
import { answer, begin, score, type Session } from './dialogue'
import './conversation.css'

interface ConversationProps {
  onExit: () => void
  onComplete: (correct: number, total: number) => void
  sound: boolean
  t: Messages
  scenarios: Scenario[]
  lang: Language
}

const icons: Record<TalkIcon, typeof Coffee> = {
  cafe: Coffee, market: Apple, station: TrainFront, hotel: BedDouble, directions: MapPin, plans: CalendarDays,
  restaurant: UtensilsCrossed, shop: ShoppingBag, doctor: Stethoscope, friends: Users, phone: Phone, home: House,
}

function Chooser({ scenarios, start }: { scenarios: Scenario[]; start: (scenario: Scenario) => void }) {
  return (
    <div className="conversation-scenes">
      {scenarios.map(scenario => {
        const Icon = icons[scenario.icon]
        return (
          <button type="button" key={scenario.id} className="conversation-press conversation-scene"
            onClick={() => start(scenario)}>
            <Icon size={30} aria-hidden />
            <span>
              <strong>{scenario.title}</strong>
              <small>{scenario.goal}</small>
            </span>
            <ChevronRight size={22} aria-hidden />
          </button>
        )
      })}
    </div>
  )
}

function Pino({ line, translated, t, lang }: { line: Pair; translated: boolean; t: Messages; lang: Language }) {
  return (
    <div className="conversation-pino">
      <img src="/pino.webp" alt="Pino" />
      <div className="conversation-bubble">
        <p lang={lang}>{line.phrase}</p>
        {translated && <p className="conversation-translation">{line.meaning}</p>}
        <div className="conversation-audio">
          <button type="button" onClick={() => speak(line.phrase)}><Volume2 size={20} aria-hidden /> {t.common.listen}</button>
          <button type="button" onClick={() => speak(line.phrase, true)}><Turtle size={21} aria-hidden /> {t.common.slow}</button>
        </div>
      </div>
    </div>
  )
}

function Thread({ session, turn, translated, t }: { session: Session; turn: Turn; translated: boolean; t: Messages }) {
  const thread = useRef<HTMLDivElement>(null)
  const active = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    active.current?.focus()
  }, [turn])

  useLayoutEffect(() => {
    const log = thread.current!
    const prompt = active.current!
    const latest = () => {
      // On short screens keep the start of a long translated prompt in view.
      log.scrollTop = log.scrollHeight - Math.max(log.clientHeight, prompt.offsetHeight + 16)
    }
    latest()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(latest)
    observer.observe(log)
    return () => observer.disconnect()
  }, [turn, translated])

  return (
    <div className="conversation-thread" ref={thread} tabIndex={0} role="region" aria-label={t.talk.log}>
      <div className="conversation-messages">
        {session.history.map(({ step, reply, said, firstTry }) => {
          const prompt = session.scenario.turns[step]
          return (
            <div className="conversation-history" key={step}>
              <div className="conversation-past">
                <strong>Pino</strong>
                <p lang={session.lang}>{prompt.phrase}</p>
                {translated && <p className="conversation-translation">{prompt.meaning}</p>}
              </div>
              <div className="conversation-sent">
                <strong><Check size={16} aria-hidden />{firstTry ? t.talk.right : t.talk.fixed}</strong>
                <p lang={session.lang}>{said}</p>
                {translated && <p className="conversation-translation">{reply.meaning}</p>}
              </div>
            </div>
          )
        })}
        <div ref={active} tabIndex={-1} className="conversation-current">
          <Pino line={turn} translated={translated} t={t} lang={session.lang} />
        </div>
      </div>
    </div>
  )
}

interface ReplyBoxProps {
  t: Messages
  lang: Language
  turn: Turn
  mistake: Session['mistake']
  writing: boolean
  translated: boolean
  send: (text: string) => void
}

function ReplyBox({ t, lang, turn, mistake, writing, translated, send }: ReplyBoxProps) {
  const [draft, setDraft] = useState('')
  const [hint, setHint] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const example = turn.options.find(option => 'next' in option)

  return (
    <div className="conversation-reply">
      <div className="conversation-task">
        <h2 id="conversation-task">{turn.task}</h2>
        <button type="button" aria-expanded={hint} aria-controls="conversation-hint" onClick={() => setHint(!hint)}>
          <Lightbulb size={19} aria-hidden /> {t.talk.tip}
        </button>
      </div>
      <p className="conversation-hint" id="conversation-hint" hidden={!hint}>{turn.hint}</p>
      {mistake && (
        <div className="conversation-error" id="conversation-error" role="alert">
          <RotateCcw size={19} aria-hidden />
          <p><strong>{t.talk.retry}</strong> {mistake.reason || t.talk.unknown}
            {writing && example && <> {t.talk.example} <strong lang={lang}>{example.phrase}</strong></>}
          </p>
        </div>
      )}
      {writing ? (
        <form className="conversation-form" onSubmit={event => {
          event.preventDefault()
          if (!draft.trim()) return
          input.current?.focus()
          send(draft)
        }}>
          <input ref={input} lang={lang} type="text" maxLength={150} autoComplete="off" spellCheck={false}
            enterKeyHint="send" aria-label={t.talk.answer} placeholder={t.talk.placeholder}
            aria-invalid={mistake?.submitted === draft} aria-describedby={`conversation-task${mistake ? ' conversation-error' : ''}`}
            value={draft} onChange={event => setDraft(event.target.value)} />
          <button className="conversation-press conversation-action" type="submit" disabled={!draft.trim()}>
            {t.talk.send} <Send size={19} aria-hidden />
          </button>
        </form>
      ) : (
        <div className="conversation-options" role="group" aria-labelledby="conversation-task">
          {turn.options.map(option => {
            const wrong = option.id === mistake?.id
            return (
              <button type="button" key={option.id} className="conversation-press conversation-option"
                aria-describedby={wrong ? 'conversation-error' : undefined} onClick={() => send(option.phrase)}>
                <span>
                  <span lang={lang}>{option.phrase}</span>
                  {translated && <small>{option.meaning}</small>}
                </span>
                {wrong ? <CircleX size={21} aria-hidden /> : <ArrowRight size={20} aria-hidden />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Summary({ session, ending, onComplete, t }: {
  session: Session
  ending: Pair
  onComplete: ConversationProps['onComplete']
  t: Messages
}) {
  const { correct, total } = score(session)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { heading.current?.focus() }, [])

  return (
    <div className="conversation-shell conversation-summary">
      <h1 ref={heading} tabIndex={-1}>{t.talk.done}</h1>
      <p><strong>{t.talk.score(correct, total)}</strong>{t.talk.scoreText}</p>
      <Pino line={ending} translated t={t} lang={session.lang} />
      <h2>{t.talk.repeat}</h2>
      <ul>
        {session.history.map(({ step, reply, firstTry }) => (
          <li key={step}>
            <button type="button" onClick={() => speak(reply.phrase)} aria-label={t.common.listenTo(reply.phrase)}>
              <Volume2 size={21} aria-hidden />
            </button>
            <span>
              <strong lang={session.lang}>{reply.phrase}</strong>
              <small>{reply.meaning}</small>
              {!firstTry && <small className="conversation-corrected"><RotateCcw size={14} aria-hidden /> {t.talk.corrected}</small>}
            </span>
            {firstTry && <CircleCheck size={21} aria-label={t.talk.firstTry} />}
          </li>
        ))}
      </ul>
      <button type="button" className="conversation-press conversation-action" onClick={() => onComplete(correct, total)}>
        {t.talk.finish} <Check size={22} aria-hidden />
      </button>
    </div>
  )
}

export function Conversation({ onExit, onComplete, sound, t, scenarios, lang }: ConversationProps) {
  const [session, setSession] = useState<Session>()
  const [writing, setWriting] = useState(false)
  const [translated, setTranslated] = useState(false)

  function show(next: Session) {
    setSession(next)
    if (sound && !next.mistake) {
      const line = typeof next.step === 'string' ? next.scenario.turns[next.step] : next.step
      speak(line.phrase)
    }
  }

  if (session && typeof session.step !== 'string') {
    return (
      <main className="conversation-page">
        <Summary session={session} ending={session.step} onComplete={onComplete} t={t} />
      </main>
    )
  }

  const step = typeof session?.step === 'string' ? session.step : undefined
  const turn = step && session?.scenario.turns[step]
  return (
    <main className="conversation-page">
      <div className={`conversation-shell ${session ? 'conversation-chat' : 'conversation-chooser'}`}>
        <header className="conversation-header">
          <button type="button" aria-label={t.talk.exit} onClick={onExit}><X aria-hidden /></button>
          <h1>{session ? session.scenario.title : t.talk.title}</h1>
          <button type="button" aria-pressed={translated} aria-label={t.talk.translate}
            title={t.talk.translate} onClick={() => setTranslated(!translated)}>
            <Languages size={21} aria-hidden /> <span>{t.talk.translation}</span>
          </button>
        </header>
        {session && turn ? (
          <>
            <div className="conversation-progress">
              <progress max={session.scenario.length} value={session.history.length} aria-label={t.talk.answered} />
              <span>{t.talk.progress(session.history.length, session.scenario.length)}</span>
            </div>
            <Thread session={session} turn={turn} translated={translated} t={t} />
          </>
        ) : (
          <div className="conversation-pino">
            <img src="/pino.webp" alt="Pino" />
            <div className="conversation-bubble">
              <p>{t.talk.where}</p>
              <p className="conversation-translation" aria-live="polite">
                {writing ? t.talk.write(lang) : t.talk.choose}
              </p>
            </div>
          </div>
        )}
        <div className="conversation-modes" role="group" aria-label={t.talk.modes}>
          <button type="button" aria-pressed={!writing} onClick={() => setWriting(false)}>
            <ListChecks size={20} aria-hidden /> {t.talk.pick}
          </button>
          <button type="button" aria-pressed={writing} onClick={() => setWriting(true)}>
            <Keyboard size={20} aria-hidden /> {t.talk.type}
          </button>
        </div>
        {session && turn
          ? <ReplyBox key={step} t={t} lang={lang} turn={turn} mistake={session.mistake} writing={writing}
              translated={translated} send={text => show(answer(session, text))} />
          : <Chooser scenarios={scenarios} start={scene => show(begin(scene, lang))} />}
      </div>
    </main>
  )
}
