import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Clock, Infinity, X } from 'lucide-react'
import { Art } from './Art'
import { Question } from './Exercise'
import { buy, daily, loseHeart, prices, type Result } from './progress'
import { advance, chime, initialRound, type grade, type Session } from './study'
import { Meter, Modal, useApp } from './ui'
import './lesson.css'

export function LessonView({ session, exit, finish }: {
  session: Session; exit: () => void; finish: (result: Result) => void
}) {
  const { p, update, go } = useApp()
  const [round, setRound] = useState(() => initialRound(session.exercises))
  const [verdict, setVerdict] = useState<ReturnType<typeof grade> | null>(null)
  const [quit, setQuit] = useState(false)
  const [started] = useState(Date.now)
  const [remaining, setRemaining] = useState(90)
  const ended = useRef(false)
  const task = round.queue[0]
  const hard = session.mode === 'legend' || session.mode === 'placement'
  const timed = session.mode === 'timed'
  const free = session.mode !== 'path' && session.mode !== 'legend'
  const empty = !free && p.hearts === 0 && !verdict
  const total = session.exercises.length
  const duration = Math.max(1, Math.round((Date.now() - started) / 1000))
  const end = useCallback((r: typeof round, passed: boolean) => {
    if (ended.current) return
    ended.current = true
    finish({ ...r, id: session.id, mode: session.mode, seconds: duration, passed, skip: session.skip })
  }, [finish, session, duration])
  useEffect(() => {
    if (!timed) return
    const id = setInterval(() => setRemaining(Math.max(0, 90 - Math.floor((Date.now() - started) / 1000))), 250)
    return () => clearInterval(id)
  }, [timed, started])
  useEffect(() => {
    if (remaining === 0) {
      const last = verdict ? advance(round, verdict !== 'wrong', false) : round
      end(last, last.correct === total)
    }
  }, [remaining, round, end, total, verdict])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !quit && !empty) { e.preventDefault(); setQuit(true) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [quit, empty])
  function check(v: ReturnType<typeof grade>) {
    if (verdict) return
    if (p.settings.sound) chime(v === 'wrong' ? 'wrong' : 'right')
    if (v === 'wrong') {
      update(prev => {
        const next = free ? prev : loseHeart(prev)
        return next.mistakes.includes(task.key) ? next : { ...next, mistakes: [...next.mistakes, task.key] }
      })
    }
    setVerdict(v)
  }
  function next() {
    const r = advance(round, verdict !== 'wrong', !hard && !timed)
    if (!r.queue.length) {
      end(r, session.mode === 'placement' ? r.correct / total >= .8 : r.correct === total)
    } else {
      setRound(r)
      setVerdict(null)
      window.scrollTo(0, 0)
    }
  }
  const solved = total - round.queue.length + Number(!!verdict && (verdict !== 'wrong' || hard || timed))
  return <main className="lesson">
    <header className="lesson-top">
      <button className="icon-btn" aria-label="Lektion verlassen" onClick={() => setQuit(true)}><X size={29} strokeWidth={3}/></button>
      <div className="expand"><Meter value={solved} max={total}/></div>
      {timed ? <b className="row"><Clock/>{remaining} s</b> :
        <b className="row hearts"><Art name="heart" size={31}/>{free ? <Infinity size={24} aria-label="Unbegrenzt"/> : p.hearts}</b>}
    </header>
    <div className="lesson-name">{session.title} · {Math.min(total, total - round.queue.length + 1)} / {total}
      {round.combo >= 3 && <span> · {round.combo} in Folge!</span>}</div>
    {!empty && <Question key={round.attempts} task={task} hard={hard}
      verdict={verdict} onGrade={check} onNext={next} repeat={round.missed.includes(task.key)}/>}
    {quit && !empty && <Modal title="Lektion verlassen?" close={() => setQuit(false)}>
      <img className="mini-pino" src="/heart.webp" alt=""/>
      <p>Du erhältst für diese Runde keine XP. Fehler und verlorene Herzen bleiben gespeichert.</p>
      <button className="primary" onClick={() => setQuit(false)}>Weiterlernen</button>
      <button className="link" onClick={exit}>Lektion beenden</button>
    </Modal>}
    {empty && <Modal title="Keine Herzen mehr" close={exit}>
      <img className="mini-pino" src="/heart.webp" alt=""/>
      <p>Fülle deine Herzen auf und lerne weiter. Im Bereich „Üben“ kannst du kostenlos Herzen sammeln.</p>
      <button className="primary" disabled={p.gems < prices.refill} onClick={() => update(p => buy(p, 'refill'))}>Auffüllen · {prices.refill}<Art name="gem" size={22}/></button>
      <button className="secondary" onClick={() => go('ueben')}>Kostenlos üben</button>
    </Modal>}
  </main>
}

export function Results({ result, xp, gems, exit }: { result: Result; xp: number; gems: number; exit: () => void }) {
  const { p } = useApp()
  const passed = result.passed !== false
  const today = daily(p)
  const elapsed = `${Math.floor(result.seconds / 60)}:${String(result.seconds % 60).padStart(2, '0')}`
  const percentage = Math.round(result.correct / Math.max(1, result.attempts) * 100)
  const heading = !passed ? 'Fast geschafft!' : result.mode === 'placement' ? 'Test bestanden!' :
    result.mode === 'legend' ? 'Goldstufe erreicht!' : 'Lektion geschafft!'
  return <main className="results">
    <img src={passed ? '/win.webp' : '/read.webp'} alt="Pino"/>
    <h1>{heading}</h1>
    <p>{!passed ? result.mode === 'placement' ? 'Du brauchst 80 %, um die Einheit zu überspringen.' :
      result.mode === 'legend' ? 'Für Gold brauchst du eine fehlerfreie Runde.' : 'Versuch es noch einmal gegen die Uhr!' :
      percentage === 100 ? 'Perfekt! Alle Antworten waren richtig.' : 'Gut gemacht! Bleib weiter dran.'}</p>
    <div className="scoreboard">
      <div><span>Gesamt</span><b><Art name="bolt" size={25}/>{xp} XP</b></div>
      <div><span>Richtig</span><b><CheckCircle2 size={22}/>{percentage} %</b></div>
      <div><span>Zeit</span><b><Clock size={22}/>{elapsed}</b></div>
    </div>
    {passed && <div className="group">
      <div className="spread"><b>Tagesziel</b><span>{today.xp} / {p.settings.goal} XP</span></div>
      <Meter value={today.xp} max={p.settings.goal}/>
      <div className="row result-rewards"><Art name="fire"/>{p.streak} {p.streak === 1 ? 'Tag' : 'Tage'} Streak
        {gems > 0 && <><Art name="gem" size={28}/>+{gems}</>}
      </div>
    </div>}
    <button autoFocus className="primary" onClick={exit}>Weiter</button>
  </main>
}
