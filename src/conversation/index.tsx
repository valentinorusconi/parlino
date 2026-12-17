import { useLayoutEffect, useRef, useState } from 'react'
import {
  Apple, ArrowRight, BedDouble, CalendarDays, Check, ChevronRight, CircleCheck, CircleX,
  Coffee, Keyboard, Languages, Lightbulb, ListChecks, MapPin, RotateCcw, Send, TrainFront,
  Turtle, Volume2, X,
} from 'lucide-react'
import { speak } from '../audio'
import { answer, begin, score, type Line, type Scenario, type Session, type Turn } from './dialogue'
import { scenarios } from './scenarios'
import './conversation.css'

interface ConversationProps {
  onExit: () => void
  onComplete: (correct: number, total: number) => void
  sound: boolean
}

const icons = {
  cafe: Coffee, market: Apple, station: TrainFront, hotel: BedDouble, directions: MapPin, plans: CalendarDays,
}

function Chooser({ start }: { start: (scenario: Scenario) => void }) {
  return (
    <div className="conversation-scenes">
      {scenarios.map(scenario => {
        const Icon = icons[scenario.id]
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

function Pino({ line, translated }: { line: Line; translated: boolean }) {
  return (
    <div className="conversation-pino">
      <img src="/pino.webp" alt="Pino" />
      <div className="conversation-bubble">
        <p lang="it">{line.it}</p>
        {translated && <p className="conversation-translation">{line.de}</p>}
        <div className="conversation-audio">
          <button type="button" onClick={() => speak(line.it)}><Volume2 size={20} aria-hidden /> Anhören</button>
          <button type="button" onClick={() => speak(line.it, true)}><Turtle size={21} aria-hidden /> Langsam</button>
        </div>
      </div>
    </div>
  )
}

function Thread({ session, turn, translated }: { session: Session; turn: Turn; translated: boolean }) {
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
    <div className="conversation-thread" ref={thread} tabIndex={0} role="region" aria-label="Gesprächsverlauf">
      <div className="conversation-messages">
        {session.history.map(({ step, reply, said, firstTry }) => {
          const prompt = session.scenario.turns[step]
          return (
            <div className="conversation-history" key={step}>
              <div className="conversation-past">
                <strong>Pino</strong>
                <p lang="it">{prompt.it}</p>
                {translated && <p className="conversation-translation">{prompt.de}</p>}
              </div>
              <div className="conversation-sent">
                <strong><Check size={16} aria-hidden />{firstTry ? 'Richtig!' : 'Jetzt stimmt’s!'}</strong>
                <p lang="it">{said}</p>
                {translated && <p className="conversation-translation">{reply.de}</p>}
              </div>
            </div>
          )
        })}
        <div ref={active} tabIndex={-1} className="conversation-current">
          <Pino line={turn} translated={translated} />
        </div>
      </div>
    </div>
  )
}

interface ReplyBoxProps {
  turn: Turn
  mistake: Session['mistake']
  writing: boolean
  translated: boolean
  send: (text: string) => void
}

function ReplyBox({ turn, mistake, writing, translated, send }: ReplyBoxProps) {
  const [draft, setDraft] = useState('')
  const [hint, setHint] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const example = turn.options.find(option => 'next' in option)

  return (
    <div className="conversation-reply">
      <div className="conversation-task">
        <h2 id="conversation-task">{turn.task}</h2>
        <button type="button" aria-expanded={hint} aria-controls="conversation-hint" onClick={() => setHint(!hint)}>
          <Lightbulb size={19} aria-hidden /> Tipp
        </button>
      </div>
      <p className="conversation-hint" id="conversation-hint" hidden={!hint}>{turn.hint}</p>
      {mistake && (
        <div className="conversation-error" id="conversation-error" role="alert">
          <RotateCcw size={19} aria-hidden />
          <p><strong>Versuch’s noch mal.</strong> {mistake.reason}
            {writing && example && <> Zum Beispiel: <strong lang="it">{example.it}</strong></>}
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
          <input ref={input} lang="it" type="text" maxLength={150} autoComplete="off" spellCheck={false}
            enterKeyHint="send" aria-label="Deine Antwort auf Italienisch" placeholder="Auf Italienisch antworten"
            aria-invalid={mistake?.submitted === draft} aria-describedby={`conversation-task${mistake ? ' conversation-error' : ''}`}
            value={draft} onChange={event => setDraft(event.target.value)} />
          <button className="conversation-press conversation-action" type="submit" disabled={!draft.trim()}>
            Senden <Send size={19} aria-hidden />
          </button>
        </form>
      ) : (
        <div className="conversation-options" role="group" aria-labelledby="conversation-task">
          {turn.options.map(option => {
            const wrong = option.id === mistake?.id
            return (
              <button type="button" key={option.id} className="conversation-press conversation-option"
                aria-describedby={wrong ? 'conversation-error' : undefined} onClick={() => send(option.it)}>
                <span>
                  <span lang="it">{option.it}</span>
                  {translated && <small>{option.de}</small>}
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

function Summary({ session, ending, onComplete }: {
  session: Session
  ending: Line
  onComplete: ConversationProps['onComplete']
}) {
  const { correct, total } = score(session)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { heading.current?.focus() }, [])

  return (
    <div className="conversation-shell conversation-summary">
      <h1 ref={heading} tabIndex={-1}>Gespräch geschafft!</h1>
      <p><strong>{correct} von {total}</strong> Antworten waren auf Anhieb richtig.</p>
      <Pino line={ending} translated />
      <h2>Deine Sätze zum Nachsprechen</h2>
      <ul>
        {session.history.map(({ step, reply, firstTry }) => (
          <li key={step}>
            <button type="button" onClick={() => speak(reply.it)} aria-label={`Anhören: ${reply.it}`}>
              <Volume2 size={21} aria-hidden />
            </button>
            <span>
              <strong lang="it">{reply.it}</strong>
              <small>{reply.de}</small>
              {!firstTry && <small className="conversation-corrected"><RotateCcw size={14} aria-hidden /> Korrigiert</small>}
            </span>
            {firstTry && <CircleCheck size={21} aria-label="Auf Anhieb richtig" />}
          </li>
        ))}
      </ul>
      <button type="button" className="conversation-press conversation-action" onClick={() => onComplete(correct, total)}>
        Fertig <Check size={22} aria-hidden />
      </button>
    </div>
  )
}

export function Conversation({ onExit, onComplete, sound }: ConversationProps) {
  const [session, setSession] = useState<Session>()
  const [writing, setWriting] = useState(false)
  const [translated, setTranslated] = useState(false)

  function show(next: Session) {
    setSession(next)
    if (sound && !next.mistake) {
      const line = typeof next.step === 'string' ? next.scenario.turns[next.step] : next.step
      speak(line.it)
    }
  }

  if (session && typeof session.step !== 'string') {
    return (
      <main className="conversation-page" lang="de">
        <Summary session={session} ending={session.step} onComplete={onComplete} />
      </main>
    )
  }

  const step = typeof session?.step === 'string' ? session.step : undefined
  const turn = step && session?.scenario.turns[step]
  return (
    <main className="conversation-page" lang="de">
      <div className={`conversation-shell ${session ? 'conversation-chat' : 'conversation-chooser'}`}>
        <header className="conversation-header">
          <button type="button" aria-label="Gespräch verlassen" onClick={onExit}><X aria-hidden /></button>
          <h1>{session ? session.scenario.title : 'Gespräche mit Pino'}</h1>
          <button type="button" aria-pressed={translated} aria-label="Deutsche Übersetzung"
            title="Deutsche Übersetzung" onClick={() => setTranslated(!translated)}>
            <Languages size={21} aria-hidden /> <span>Deutsch</span>
          </button>
        </header>
        {session && turn ? (
          <>
            <div className="conversation-progress">
              <progress max={session.scenario.length} value={session.history.length} aria-label="Beantwortet" />
              <span>{session.history.length} von {session.scenario.length}</span>
            </div>
            <Thread session={session} turn={turn} translated={translated} />
          </>
        ) : (
          <div className="conversation-pino">
            <img src="/pino.webp" alt="Pino" />
            <div className="conversation-bubble">
              <p><span lang="it">Ciao!</span> Wo treffen wir uns?</p>
              <p className="conversation-translation" aria-live="polite">
                {writing ? 'Antworte kurz auf Italienisch. Du kannst jederzeit zur Auswahl wechseln.'
                  : 'Wähle eine passende Antwort. Im Café ist der Einstieg besonders leicht.'}
              </p>
            </div>
          </div>
        )}
        <div className="conversation-modes" role="group" aria-label="Antwortmodus">
          <button type="button" aria-pressed={!writing} onClick={() => setWriting(false)}>
            <ListChecks size={20} aria-hidden /> Auswählen
          </button>
          <button type="button" aria-pressed={writing} onClick={() => setWriting(true)}>
            <Keyboard size={20} aria-hidden /> Selbst schreiben
          </button>
        </div>
        {session && turn
          ? <ReplyBox key={step} turn={turn} mistake={session.mistake} writing={writing}
              translated={translated} send={text => show(answer(session, text))} />
          : <Chooser start={scene => show(begin(scene))} />}
      </div>
    </main>
  )
}
