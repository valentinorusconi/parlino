import { useEffect, useRef, useState } from 'react'
import { Check, Flag, Keyboard, Lightbulb, Mic, Turtle, Volume2, X } from 'lucide-react'
import { Art } from './Art'
import { speak, stopSpeech } from './audio'
import type { Pair } from './course/types'
import type { Messages } from './i18n'
import { letters, locales, type Language } from './lang'
import { answer, chime, grade, lexicon, shuffle, tokens, type Task, type Verdict } from './study'
import { useApp, Voice } from './ui'

function Transcript({ pairs, help }: { pairs: Pair[]; help: boolean }) {
  const { course } = useApp()
  const [shown, setShown] = useState<number[]>([])
  return <div className="transcript">{pairs.map((pair, i) =>
    <div key={i} className="row">
      <Voice text={pair.phrase}/>
      <button disabled={!help} onClick={() => setShown(shown.includes(i) ? shown.filter(n => n !== i) : [...shown, i])}>
        <span lang={course.to}>{pair.phrase}</span>{shown.includes(i) && <p className="sub">{pair.meaning}</p>}
      </button>
    </div>
  )}</div>
}

function Match({ pairs, disabled, onPair }: { pairs: Pair[]; disabled: boolean; onPair: (finished: boolean, wrong: boolean) => void }) {
  const { p, course } = useApp()
  const [order] = useState(() => ({ phrase: shuffle(pairs), meaning: shuffle(pairs) }))
  const [pick, setPick] = useState<{ item: Pair; side: keyof Pair }>()
  const [hits, setHits] = useState<Pair[]>([])
  const [miss, setMiss] = useState<Pair>()
  useEffect(() => {
    if (!miss) return
    const id = setTimeout(() => { setMiss(undefined); setPick(undefined) }, 480)
    return () => clearTimeout(id)
  }, [miss])
  function select(item: Pair, side: keyof Pair) {
    if (miss) return
    if (side === 'phrase' && p.settings.autoSpeak) speak(item.phrase)
    if (!pick || side === pick.side) {
      setPick(pick?.item === item ? undefined : { item, side })
    } else if (item === pick.item) {
      setHits([...hits, item])
      setPick(undefined)
      if (p.settings.sound) chime('pair')
      if (hits.length + 1 === pairs.length) onPair(true, false)
    } else {
      setMiss(item)
      if (p.settings.sound) chime('wrong')
      onPair(false, true)
    }
  }
  return <div className="pair-game">{(['phrase', 'meaning'] as const).map(side => <div key={side}>
    {order[side].map((item, i) => {
      const chosen = item === pick?.item && side === pick.side
      return <button key={i} lang={side === 'phrase' ? course.to : course.from} disabled={disabled || hits.includes(item)}
        aria-pressed={chosen} onClick={() => select(item, side)}
        className={`answer-option ${hits.includes(item) ? 'matched' : miss && (chosen || item === miss && side !== pick?.side) ? 'mismatch' : ''}`}>
        {item[side]}
      </button>
    })}
  </div>)}</div>
}

type Recognition = {
  lang: string; start: () => void; abort: () => void
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: () => void; onend: () => void
}
function Speaking({ lang, t, change, fallback }: { lang: Language; t: Messages; change: (s: string) => void; fallback: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const listener = useRef<Recognition | null>(null)
  useEffect(() => () => {
    const rec = listener.current
    listener.current = null
    rec?.abort()
  }, [])
  function listen() {
    const host = window as Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
    const Engine = host.SpeechRecognition ?? host.webkitSpeechRecognition
    if (!Engine) return fallback()
    stopSpeech()
    try {
      const rec = new Engine()
      listener.current = rec
      rec.lang = locales[lang]
      rec.onresult = e => { if (listener.current === rec) change(e.results[0][0].transcript) }
      rec.onerror = () => { if (listener.current === rec) { setError(true); setBusy(false) } }
      rec.onend = () => { if (listener.current === rec) setBusy(false) }
      setBusy(true)
      setError(false)
      rec.start()
    } catch { fallback() }
  }
  return <div className="group center">
    <button className="secondary" disabled={busy} onClick={listen}><Mic/>{busy ? t.exercise.listening : t.exercise.tapToSpeak}</button>
    {error && <p role="status">{t.exercise.noSpeech}</p>}
    <button className="link" onClick={fallback}>{t.exercise.cantSpeak}</button>
  </div>
}

/** Pino reacts to the answer: cheering, thinking about a small slip, or encouraging after a mistake. */
const reaction = (verdict: Verdict | null) => verdict === null ? '/pino.webp' :
  verdict === 'right' ? '/pino-happy.webp' : verdict === 'wrong' ? '/pino-oops.webp' : '/pino-think.webp'

export function Question({ task: e, hard, verdict, onGrade, onNext, onReport, repeat }: {
  task: Task; hard: boolean; verdict: Verdict | null; onGrade: (v: Verdict, answer: string) => void
  onNext: () => void; onReport: () => void; repeat: boolean
}) {
  const { p, course, t } = useApp()
  const k = e.kind
  const solution = answer(e)
  const [choices] = useState(() => shuffle([solution, ...e.distractors ?? []]))
  const [chips] = useState(() => shuffle([...tokens(solution), ...e.distractors ?? []]))
  const [selected, setSelected] = useState<number[]>([])
  const [value, setValue] = useState('')
  const [typing, setTyping] = useState(k === 'type' || k === 'speak' && !p.settings.mic)
  const [hint, setHint] = useState(false)
  const [explain, setExplain] = useState(false)
  const [showText, setShowText] = useState(false)
  const [pairMiss, setPairMiss] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const isStory = k === 'story' || k === 'dialogue'
  // Without a microphone, a speaking exercise becomes typing the sentence shown.
  const promptInTarget = k === 'choice' || k === 'speak'
  const choosing = isStory || k === 'choice' || k === 'gap' || k === 'image'
  const usingBank = !typing && (k === 'bank' || k === 'listen')
  const reply = usingBank ? selected.map(i => chips[i]).join(' ') : value
  const checked = verdict !== null
  const right = checked && verdict !== 'wrong'
  const canCheck = reply.trim().length > 0 && !checked
  const check = () => onGrade(grade(e, reply, course.to, typing || k === 'speak', lexicon(course)), reply)

  useEffect(() => {
    const failed = () => setShowText(true)
    window.addEventListener('parlino:speech-error', failed)
    if (p.settings.autoSpeak && ['choice', 'listen', 'speak'].includes(k)) speak(e.phrase)
    return () => { window.removeEventListener('parlino:speech-error', failed); stopSpeech() }
  }, [e, k, p.settings.autoSpeak])
  useEffect(() => {
    function keys(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
      if (!checked && choosing && choices[Number(event.key) - 1]) {
        setValue(choices[Number(event.key) - 1])
        if (event.target instanceof HTMLButtonElement) event.target.blur()
      }
      if (event.key !== 'Enter' || event.repeat) return
      // Let Enter activate focused controls (tip, audio, exit, explanation),
      // but allow a learner to confirm a selected option without tabbing away.
      if (event.target instanceof HTMLButtonElement &&
        !event.target.matches('.check-btn, .choices [aria-pressed=true]')) return
      if (checked || canCheck) {
        event.preventDefault()
        if (checked) onNext()
        else check()
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  const correctText = k === 'match' ? t.exercise.allPairs :
    isStory ? solution : k === 'choice' ? e.meaning : `${e.phrase} · ${e.meaning}`
  const verdictText = verdict === 'accent' ? t.exercise.accent : verdict === 'typo' ? t.exercise.typo :
    right ? t.exercise.right : k === 'match' ? t.exercise.pairsAgain : t.exercise.solution
  return <>
    <section className="question">
      {repeat && <p className="repeat">{t.lesson.again}</p>}
      <h1>{t.exercise.heading[k === 'speak' && typing ? 'copy' : k](course.to)}</h1>
      <div className="challenge">
        {k === 'listen' ? <div className="hear">
          <img alt="" src={checked ? reaction(verdict) : '/listen.webp'}/>
          <button className="hear-btn" aria-label={t.common.listen} onClick={() => speak(e.phrase)}><Volume2 size={38}/></button>
          <button className="hear-btn slow" aria-label={t.common.slow} onClick={() => speak(e.phrase, true)}><Turtle size={29}/></button>
        </div> : k === 'match' ? null : k === 'image' && e.image ?
          <div className="picture" role="img" aria-label={e.meaning}><Art name={e.image} size={118}/></div>
          : isStory ? <><Transcript pairs={e.pairs ?? []} help={!hard}/><h3>{e.prompt}</h3></>
          : <div className="prompt">
            <img alt="Pino" src={reaction(verdict)} className={checked ? 'react' : ''}/>
            <div>{(k === 'choice' || k === 'speak') && <Voice text={e.phrase}/>}
              <span lang={k === 'gap' || promptInTarget ? course.to : course.from}>{k === 'gap' ? e.prompt : promptInTarget ? e.phrase : e.meaning}</span>
            </div>
          </div>}
        {k === 'listen' && (showText || checked) && <p className="center" lang={course.to}>{e.phrase}</p>}
        {k === 'listen' && !showText && !checked && <button className="link" onClick={() => setShowText(true)}>{t.exercise.cantListen}</button>}
        {choosing && <div className="choices">{choices.map((choice, i) =>
          <button key={i} className={`answer-option ${checked && choice === solution ? 'correct' : checked && choice === value ? 'mismatch' : ''}`}
            disabled={checked} aria-pressed={value === choice} onClick={() => setValue(choice)}
            lang={k === 'choice' || k === 'story' ? course.from : course.to}>
            <kbd>{i + 1}</kbd><span>{choice}</span>
          </button>)}</div>}
        {k === 'match' && <Match pairs={e.pairs!} disabled={checked} onPair={(finished, wrong) => {
          if (wrong) setPairMiss(true)
          if (finished) onGrade(pairMiss ? 'wrong' : 'right', '')
        }}/>}
        {k === 'speak' && !typing && <>
          {value && <p className="center" aria-live="polite">{t.exercise.heard} <b lang={course.to}>{value}</b></p>}
          {!checked && <Speaking lang={course.to} t={t} change={setValue} fallback={() => { setValue(''); setTyping(true) }}/>}
        </>}
        {usingBank && <>
          <div className="chip-line" aria-label={t.exercise.yourAnswer}>
            {selected.map(i => <button key={i} className="chip" lang={course.to} disabled={checked} onClick={() => setSelected(selected.filter(n => n !== i))}>{chips[i]}</button>)}
          </div>
          <div className="bank">{chips.map((word, i) => <button key={i} lang={course.to} className={`chip ${selected.includes(i) ? 'picked' : ''}`}
            disabled={checked || selected.includes(i)} onClick={() => setSelected([...selected, i])}>{word}</button>)}</div>
        </>}
        {typing && <div className="write">
          <textarea ref={input} className="writing" lang={course.to} aria-label={t.exercise.answerIn(course.to)} placeholder={t.exercise.writeIn(course.to)}
            spellCheck={false} autoCorrect="off" autoCapitalize="off" readOnly={checked} value={value} autoFocus onChange={event => setValue(event.target.value)}/>
          {!checked && letters[course.to].length > 0 && <div>{letters[course.to].map(mark =>
            <button key={mark} className="chip" onClick={() => {
              const node = input.current!
              node.setRangeText(mark, node.selectionStart, node.selectionEnd, 'end')
              setValue(node.value)
              node.focus()
            }}>{mark}</button>)}</div>}
        </div>}
        {!checked && (k === 'listen' || k === 'bank') &&
          <button className="link use-keys" onClick={() => setTyping(!typing)}><Keyboard size={21}/>{typing ? t.exercise.useBank : t.exercise.useKeyboard}</button>}
        {hint && !checked && <p className="hint">{e.tip}</p>}
      </div>
    </section>
    <footer className={`lesson-bottom ${checked ? right ? 'yes' : 'no' : ''}`}>
      <div>
        {checked ? <div className="feedback">
          <div className="verdict-mark">{right ? <Check strokeWidth={4}/> : <X strokeWidth={4}/>}</div>
          <div role="status">
            <h2>{verdictText}</h2>
            <p>{correctText}{['gap', 'type', 'bank', 'image'].includes(k) && <Voice text={e.phrase}/>}</p>
            <div className="row feedback-tools">
              {!hard && <button onClick={() => setExplain(!explain)}>{explain ? t.exercise.hideWhy : t.exercise.why}</button>}
              <button className="report" onClick={onReport}><Flag size={17}/>{t.exercise.report}</button>
            </div>
            {explain && <p className="why">{e.tip}</p>}
          </div>
        </div> : <div>{!hard && k !== 'match' && <button className="link use-keys" onClick={() => setHint(!hint)}><Lightbulb size={21}/>{hint ? t.exercise.hideTip : t.exercise.tip}</button>}</div>}
        <button disabled={!checked && !canCheck} className="primary check-btn"
          onClick={checked ? onNext : check}>{checked ? t.common.next : t.exercise.check}</button>
      </div>
    </footer>
  </>
}
