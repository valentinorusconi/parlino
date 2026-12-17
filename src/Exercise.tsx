import { useEffect, useRef, useState } from 'react'
import { Apple, Check, Coffee, Croissant, GlassWater, Keyboard, Lightbulb, Mic, Pizza, TrainFront, Turtle, Volume2, X } from 'lucide-react'
import { Art } from './Art'
import { speak, stopSpeech } from './audio'
import type { Exercise, Pair } from './course/types'
import { answer, chime, grade, shuffle, tokens, type Task } from './study'
import { useApp, Voice } from './ui'

const headings = {
  choice: 'Wähle die richtige Übersetzung', bank: 'Schreibe auf Italienisch',
  type: 'Schreibe auf Italienisch', gap: 'Fülle die Lücke aus',
  match: 'Finde die passenden Paare', speak: 'Sprich den Satz nach',
  listen: 'Was hörst du?', image: 'Wie heißt das auf Italienisch?',
  story: 'Lies die Geschichte', dialogue: 'Ergänze das Gespräch',
}

function Picture({ image }: { image: NonNullable<Exercise['image']> }) {
  if (image === 'ice' || image === 'book' || image === 'home' || image === 'heart') return <Art name={image} size={110}/>
  const [Icon, fill, stroke] = ({
    coffee: [Coffee, '#ffdd94', '#a66327'], water: [GlassWater, '#b9f1ff', '#1aa3df'],
    pizza: [Pizza, '#ffd65d', '#e15322'], bread: [Croissant, '#ffd577', '#d57b24'],
    apple: [Apple, '#ff8677', '#ce342a'], train: [TrainFront, '#9fddff', '#2683c3'],
  } as const)[image]
  return <Icon size={105} strokeWidth={1.65} fill={fill} color={stroke}/>
}
function Transcript({ pairs, help }: { pairs: Pair[]; help: boolean }) {
  const [shown, setShown] = useState<number[]>([])
  return <div className="transcript">{pairs.map((pair, i) =>
    <div key={i} className="row">
      <Voice text={pair.it}/>
      <button disabled={!help} onClick={() => setShown(shown.includes(i) ? shown.filter(n => n !== i) : [...shown, i])}>
        <span lang="it">{pair.it}</span>{shown.includes(i) && <p className="sub">{pair.de}</p>}
      </button>
    </div>
  )}</div>
}

function Match({ pairs, disabled, onPair }: { pairs: Pair[]; disabled: boolean; onPair: (finished: boolean, wrong: boolean) => void }) {
  const { p } = useApp()
  const [order] = useState(() => ({ it: shuffle(pairs), de: shuffle(pairs) }))
  const [pick, setPick] = useState<{ item: Pair; lang: keyof Pair }>()
  const [hits, setHits] = useState<Pair[]>([])
  const [miss, setMiss] = useState<Pair>()
  useEffect(() => {
    if (!miss) return
    const id = setTimeout(() => { setMiss(undefined); setPick(undefined) }, 480)
    return () => clearTimeout(id)
  }, [miss])
  function select(item: Pair, lang: keyof Pair) {
    if (miss) return
    if (lang === 'it' && p.settings.autoSpeak) speak(item.it)
    if (!pick || lang === pick.lang) {
      setPick(pick?.item === item ? undefined : { item, lang })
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
  return <div className="pair-game">{(['it', 'de'] as const).map(lang => <div key={lang}>
    {order[lang].map((item, i) => {
      const chosen = item === pick?.item && lang === pick.lang
      return <button key={i} lang={lang} disabled={disabled || hits.includes(item)}
        aria-pressed={chosen} onClick={() => select(item, lang)}
        className={`answer-option ${hits.includes(item) ? 'matched' : miss && (chosen || item === miss && lang !== pick?.lang) ? 'mismatch' : ''}`}>
        {item[lang]}
      </button>
    })}
  </div>)}</div>
}

type Recognition = {
  lang: string; start: () => void; abort: () => void
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: () => void; onend: () => void
}
function Speaking({ change, fallback }: { change: (s: string) => void; fallback: () => void }) {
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
      rec.lang = 'it-IT'
      rec.onresult = e => { if (listener.current === rec) change(e.results[0][0].transcript) }
      rec.onerror = () => { if (listener.current === rec) { setError(true); setBusy(false) } }
      rec.onend = () => { if (listener.current === rec) setBusy(false) }
      setBusy(true)
      setError(false)
      rec.start()
    } catch { fallback() }
  }
  return <div className="group center">
    <button className="secondary" disabled={busy} onClick={listen}><Mic/>{busy ? 'Ich höre zu …' : 'Zum Sprechen tippen'}</button>
    {error && <p role="status">Keine Sprache erkannt. Prüfe den Mikrofonzugriff oder tippe deine Antwort.</p>}
    <button className="link" onClick={fallback}>Ich kann gerade nicht sprechen</button>
  </div>
}

type Verdict = ReturnType<typeof grade>
export function Question({ task: e, hard, verdict, onGrade, onNext, repeat }: {
  task: Task; hard: boolean; verdict: Verdict | null; onGrade: (v: Verdict) => void; onNext: () => void; repeat: boolean
}) {
  const { p } = useApp()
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
  const choosing = isStory || k === 'choice' || k === 'gap' || k === 'image'
  const usingBank = !typing && (k === 'bank' || k === 'listen')
  const reply = usingBank ? selected.map(i => chips[i]).join(' ') : value
  const checked = verdict !== null
  const right = checked && verdict !== 'wrong'
  const canCheck = reply.trim().length > 0 && !checked

  useEffect(() => {
    const failed = () => setShowText(true)
    window.addEventListener('parlino:speech-error', failed)
    if (p.settings.autoSpeak && ['choice', 'listen', 'speak'].includes(k)) speak(e.it)
    return () => { window.removeEventListener('parlino:speech-error', failed); stopSpeech() }
  }, [e, k, p.settings.autoSpeak])
  useEffect(() => {
    function keys(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
      if (!checked && choosing && choices[Number(event.key) - 1]) setValue(choices[Number(event.key) - 1])
      if (event.key !== 'Enter' || event.repeat) return
      if (!checked && event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible') && !event.target.classList.contains('check-btn')) return
      if (checked || canCheck) {
        event.preventDefault()
        if (checked) onNext()
        else onGrade(grade(e, reply))
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  const correctText = k === 'match' ? 'Alle Paare gefunden' :
    isStory || k === 'gap' ? solution : k === 'choice' ? e.de : `${e.it} · ${e.de}`
  return <>
    <section className="question">
      {repeat && <p className="repeat">Noch einmal</p>}
      <h1>{headings[k]}</h1>
      <div className="challenge">
        {k === 'listen' ? <div className="hear">
          <img alt="" src="/listen.webp"/>
          <button className="hear-btn" aria-label="Anhören" onClick={() => speak(e.it)}><Volume2 size={38}/></button>
          <button className="hear-btn slow" aria-label="Langsam anhören" onClick={() => speak(e.it, true)}><Turtle size={29}/></button>
        </div> : k === 'match' ? null : k === 'image' && e.image ? <div className="picture"><Picture image={e.image}/></div>
          : isStory ? <><Transcript pairs={e.pairs ?? []} help={!hard}/><h3>{e.prompt}</h3></>
          : <div className="prompt">
            <img alt="Pino" src="/pino.webp"/>
            <div>{(k === 'choice' || k === 'speak') && <Voice text={e.it}/>}
              <span lang={['choice', 'speak', 'gap'].includes(k) ? 'it' : 'de'}>{k === 'gap' ? e.prompt : k === 'choice' || k === 'speak' && !typing ? e.it : e.de}</span>
            </div>
          </div>}
        {k === 'listen' && (showText || checked) && <p className="center" lang="it">{e.it}</p>}
        {k === 'listen' && !showText && !checked && <button className="link" onClick={() => setShowText(true)}>Ich kann gerade nicht hören</button>}
        {choosing && <div className="choices">{choices.map((choice, i) =>
          <button key={i} className={`answer-option ${checked && choice === solution ? 'correct' : checked && choice === value ? 'mismatch' : ''}`}
            disabled={checked} aria-pressed={value === choice} onClick={() => setValue(choice)}>
            <kbd>{i + 1}</kbd><span>{choice}</span>
          </button>)}</div>}
        {k === 'match' && <Match pairs={e.pairs!} disabled={checked} onPair={(finished, wrong) => {
          if (wrong) setPairMiss(true)
          if (finished) onGrade(pairMiss ? 'wrong' : 'right')
        }}/>}
        {k === 'speak' && !typing && <>
          {value && <p className="center" aria-live="polite">Erkannt: <b>{value}</b></p>}
          {!checked && <Speaking change={setValue} fallback={() => { setValue(''); setTyping(true) }}/>}
        </>}
        {usingBank && <>
          <div className="chip-line" aria-label="Deine Antwort">
            {selected.map(i => <button key={i} className="chip" disabled={checked} onClick={() => setSelected(selected.filter(n => n !== i))}>{chips[i]}</button>)}
          </div>
          <div className="bank">{chips.map((word, i) => <button key={i} className={`chip ${selected.includes(i) ? 'picked' : ''}`}
            disabled={checked || selected.includes(i)} onClick={() => setSelected([...selected, i])}>{word}</button>)}</div>
        </>}
        {typing && <div className="write">
          <textarea ref={input} className="writing" lang="it" aria-label="Antwort auf Italienisch" placeholder="Auf Italienisch schreiben …"
            spellCheck={false} autoCorrect="off" autoCapitalize="off" readOnly={checked} value={value} autoFocus onChange={event => setValue(event.target.value)}/>
          {!checked && <div>{['à','è','é','ì','ò','ù','’'].map(mark =>
            <button key={mark} className="chip" onClick={() => {
              const node = input.current!
              node.setRangeText(mark, node.selectionStart, node.selectionEnd, 'end')
              setValue(node.value)
              node.focus()
            }}>{mark}</button>)}</div>}
        </div>}
        {!checked && (k === 'listen' || k === 'bank') &&
          <button className="link use-keys" onClick={() => setTyping(!typing)}><Keyboard size={21}/>{typing ? 'Wortbank verwenden' : 'Tastatur verwenden'}</button>}
        {hint && !checked && <p className="hint">{e.tip}</p>}
      </div>
    </section>
    <footer className={`lesson-bottom ${checked ? right ? 'yes' : 'no' : ''}`}>
      <div>
        {checked ? <div className="feedback">
          <div className="verdict-mark">{right ? <Check strokeWidth={4}/> : <X strokeWidth={4}/>}</div>
          <div role="status">
            <h2>{verdict === 'accent' ? 'Achte auf die Akzente' : right ? 'Sehr gut!' : k === 'match' ? 'Übe die Paare noch einmal.' : 'Richtige Lösung:'}</h2>
            <p>{correctText}</p>
            {!hard && <button onClick={() => setExplain(!explain)}>{explain ? 'Erklärung ausblenden' : 'Antwort erklären'}</button>}
            {explain && <p className="why">{e.tip}</p>}
          </div>
        </div> : <div>{!hard && k !== 'match' && <button className="link use-keys" onClick={() => setHint(!hint)}><Lightbulb size={21}/>{hint ? 'Ausblenden' : 'Tipp'}</button>}</div>}
        <button disabled={!checked && !canCheck} className="primary check-btn"
          onClick={checked ? onNext : () => onGrade(grade(e, reply))}>{checked ? 'Weiter' : 'Prüfen'}</button>
      </div>
    </footer>
  </>
}
