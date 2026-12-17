import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Clock, Infinity, X } from 'lucide-react'
import { Art } from './Art'
import { Question } from './Exercise'
import { buy, daily, loseHeart, prices, rememberMiss, type Result } from './progress'
import { Calendar } from './Shell'
import { advance, chime, initialRound, type Session, type Verdict } from './study'
import { Dialog, Meter, useApp } from './ui'
import './lesson.css'

export function LessonView({ session, exit, finish }: {
  session: Session; exit: () => void; finish: (result: Result) => void
}) {
  const { p, update, go, t, open } = useApp()
  const [round, setRound] = useState(() => initialRound(session.exercises))
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [reply, setReply] = useState('')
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
    finish({ ...r, course: session.course, id: session.id, mode: session.mode, seconds: duration, passed, skip: session.skip })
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
      if (e.key === 'Escape' && !quit && !empty && !document.querySelector('dialog[open]')) { e.preventDefault(); setQuit(true) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [quit, empty])
  function check(v: Verdict, answer: string) {
    if (verdict) return
    if (p.settings.sound) chime(v === 'wrong' ? 'wrong' : 'right')
    if (v === 'wrong') update(prev => rememberMiss(free ? prev : loseHeart(prev), session.course, task.key))
    setReply(answer)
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
      <button className="icon-btn" aria-label={t.lesson.exit} onClick={() => setQuit(true)}><X size={29} strokeWidth={3}/></button>
      <div className="expand"><Meter value={solved} max={total} name={t.common.progress}/></div>
      {timed ? <b className="row"><Clock/>{remaining} s</b> :
        <b className="row hearts"><Art name="heart" size={31}/>{free ? <Infinity size={24} aria-label={t.common.unlimited}/> : p.hearts}</b>}
    </header>
    <div className="lesson-name">{t.lesson.counter(session.title, Math.min(total, total - round.queue.length + 1), total)}
      {round.combo >= 3 && <span> · {t.lesson.combo(round.combo)}</span>}</div>
    {!empty && <Question key={round.attempts} task={task} hard={hard}
      verdict={verdict} onGrade={check} onNext={next} repeat={round.missed.includes(task.key)}
      onReport={() => open({ report: task, answer: reply })}/>}
    {quit && !empty && <Dialog title={t.lesson.quitTitle} close={() => setQuit(false)}>
      <img className="mini-pino" src="/pino-oops.webp" alt=""/>
      <p>{t.lesson.quitText}</p>
      <button className="primary" onClick={() => setQuit(false)}>{t.lesson.keep}</button>
      <button className="link" onClick={exit}>{t.lesson.quit}</button>
    </Dialog>}
    {empty && <Dialog title={t.lesson.noHearts} close={exit}>
      <img className="mini-pino" src="/heart.webp" alt=""/>
      <p>{t.lesson.noHeartsText}</p>
      <button className="primary" disabled={p.gems < prices.refill} onClick={() => update(p => buy(p, 'refill'))}>{t.lesson.refill(prices.refill)}<Art name="gem" size={22}/></button>
      <button className="secondary" onClick={() => go('ueben')}>{t.lesson.practiceFree}</button>
    </Dialog>}
  </main>
}

export function Results({ result, xp, gems, streak, exit }: {
  result: Result; xp: number; gems: number; streak: boolean; exit: () => void
}) {
  const { p, t } = useApp()
  const [celebrate, setCelebrate] = useState(false)
  const passed = result.passed !== false
  const today = daily(p)
  const elapsed = `${Math.floor(result.seconds / 60)}:${String(result.seconds % 60).padStart(2, '0')}`
  const percentage = Math.round(result.correct / Math.max(1, result.attempts) * 100)
  const heading = !passed ? t.results.almost : result.mode === 'placement' ? t.results.passedTest :
    result.mode === 'legend' ? t.results.gold : t.results.done
  if (celebrate) return <main className="results celebrate">
    <div className="flame" aria-hidden><Art name="fire" size={150}/><b>{p.streak}</b></div>
    <h1>{p.streak === 1 ? t.results.streakStart : t.results.streak(p.streak)}</h1>
    <p>{t.results.streakText}</p>
    <Calendar/>
    <button autoFocus className="primary" onClick={exit}>{t.common.next}</button>
  </main>
  return <main className="results">
    <img src={!passed ? '/read.webp' : percentage === 100 ? '/win.webp' : '/pino-happy.webp'} alt="Pino"/>
    <h1>{heading}</h1>
    <p>{!passed ? result.mode === 'placement' ? t.results.needTest :
      result.mode === 'legend' ? t.results.needGold : t.results.needTime :
      percentage === 100 ? t.results.perfect : t.results.good}</p>
    <div className="scoreboard">
      <div><span>{t.results.total}</span><b><Art name="bolt" size={25}/>{xp} XP</b></div>
      <div><span>{t.results.correct}</span><b><CheckCircle2 size={22}/>{t.common.percent(percentage)}</b></div>
      <div><span>{t.results.time}</span><b><Clock size={22}/>{elapsed}</b></div>
    </div>
    {passed && <div className="group">
      <div className="spread"><b>{t.results.goal}</b><span>{today.xp} / {p.settings.goal} XP</span></div>
      <Meter value={today.xp} max={p.settings.goal} name={t.results.goal}/>
      <div className="row result-rewards"><Art name="fire"/>{t.common.streakDays(p.streak)}
        {gems > 0 && <><Art name="gem" size={28}/>+{gems}</>}
      </div>
    </div>}
    <button autoFocus className="primary" onClick={() => passed && streak ? setCelebrate(true) : exit()}>{t.common.next}</button>
  </main>
}
