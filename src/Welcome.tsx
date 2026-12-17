import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Bell } from 'lucide-react'
import type { Learner } from './account'
import { setApiLanguage } from './account/api'
import { AuthForm } from './Community'
import { courseIds, languages, loadCourse } from './course'
import { messages } from './i18n'
import { preferredUi, uiLanguages } from './lang'
import { CourseChoice } from './Path'
import { enablePush, preparePush, pushSupport } from './push'
import './welcome.css'

/** What to do once the welcome screen is complete. */
export type Begin = 'lesson' | 'placement'
const goals = [15, 30, 50, 100]

export function Welcome({ learner, done }: { learner: Learner; done: (begin: Begin) => void }) {
  const { p, update } = learner
  const [course, setCourse] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState(p.settings.goal)
  const [level, setLevel] = useState<Begin>('lesson')
  const [time, setTime] = useState(p.settings.reminder || '19:00')
  const [remind, setRemind] = useState(true)
  const [account, setAccount] = useState(false)
  const preferred = preferredUi()
  const lang = course ? languages(course).from : preferred
  const t = messages[lang]
  const order = [preferred, ...uiLanguages.filter(l => l !== preferred)]
    .filter(from => courseIds.some(id => languages(id).from === from))
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  // Reminders after 23:00 couldn't be delivered on the same day.
  const late = remind && time > '22:59'
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = 'Parlino'
    setApiLanguage(lang)
  }, [lang])
  useEffect(() => {
    // The pressed button is gone: move focus to the new step's question.
    if (moved.current) heading.current?.focus()
    moved.current = true
    if (step === 3) preparePush()
  }, [step, account])
  function finish() {
    if (!course || late) return
    update(state => ({
      ...state, course, welcomed: true, settings: { ...state.settings, goal, reminder: remind ? time : '' },
    }))
    if (remind && time && pushSupport() === 'yes') void enablePush(time, lang).catch(() => {})
    done(level)
  }
  const to = course ? languages(course).to : 'it'
  return <main className="welcome">
    <div className="welcome-card">
      <header className="spread">
        {step > 0 ? <button className="icon-btn" aria-label={t.common.back} onClick={() => setStep(step - 1)}><ArrowLeft/></button> : <span/>}
        {step > 0 && <span className="sub">{t.welcome.step(step, 3)}</span>}
        <span/>
      </header>
      <img className="welcome-pino" src={step === 3 ? '/pino-happy.webp' : step === 2 ? '/pino-think.webp' : '/pino.webp'} alt=""/>
      {step === 0 && !account && <>
        <h1 ref={heading} tabIndex={-1}>{t.welcome.title}</h1>
        <p>{t.welcome.intro}</p>
        <h2>{t.welcome.pick}</h2>
        {order.map(from => <section key={from} className="group" lang={from}>
          <h3 className="sub">{messages[from].welcome.speak}</h3>
          <div className="course-list">{courseIds.filter(id => languages(id).from === from).map(id =>
            <CourseChoice key={id} id={id} current={course === id} choose={() => {
              setCourse(id)
              void loadCourse(id).catch(() => {})
              setStep(1)
            }}/>)}</div>
        </section>)}
        <button className="link" onClick={() => setAccount(true)}>{t.welcome.account}</button>
      </>}
      {step === 0 && account && <>
        <h1 ref={heading} tabIndex={-1}>{t.auth.login}</h1>
        <AuthForm t={t} learner={learner} initial="login" done={() => setAccount(false)}/>
        <button className="link" onClick={() => setAccount(false)}>{t.common.back}</button>
      </>}
      {step === 1 && <>
        <h1 ref={heading} tabIndex={-1}>{t.welcome.goal}</h1>
        <div className="group">{goals.map((n, i) =>
          <button key={n} className="answer-option spread" aria-pressed={goal === n} onClick={() => setGoal(n)}>
            <span>{t.goal.levels[i]}<small className="sub"> · {t.welcome.goalMinutes[i]}</small></span><b>{n} XP</b>
          </button>)}</div>
        <button className="primary" onClick={() => setStep(2)}>{t.common.next}</button>
      </>}
      {step === 2 && <>
        <h1 ref={heading} tabIndex={-1}>{t.welcome.level(to)}</h1>
        <div className="group">
          <button className="answer-option level" aria-pressed={level === 'lesson'} onClick={() => setLevel('lesson')}>
            <b>{t.welcome.beginner}</b><small className="sub">{t.welcome.beginnerText}</small>
          </button>
          <button className="answer-option level" aria-pressed={level === 'placement'} onClick={() => setLevel('placement')}>
            <b>{t.welcome.some}</b><small className="sub">{t.welcome.someText}</small>
          </button>
        </div>
        <button className="primary" onClick={() => setStep(3)}>{t.common.next}</button>
      </>}
      {step === 3 && <>
        <h1 ref={heading} tabIndex={-1}>{t.welcome.remind}</h1>
        <p>{t.welcome.remindText}</p>
        <label className="spread">{t.welcome.remindOn}
          <input type="checkbox" role="switch" checked={remind} onChange={e => setRemind(e.target.checked)}/>
        </label>
        {remind && <label className="field"><span className="row"><Bell size={19}/>{t.welcome.time}</span>
          <input type="time" value={time} max="22:59" required aria-invalid={late} aria-describedby={late ? 'late' : undefined}
            onChange={e => setTime(e.target.value)}/>
        </label>}
        {late && <p id="late" className="alert" role="alert">{t.welcome.late}</p>}
        <button className="primary" disabled={remind && (!time || late)} onClick={finish}>{t.welcome.start}</button>
      </>}
    </div>
  </main>
}
