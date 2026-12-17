import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Layers, RotateCcw, Search, Star, Turtle, Volume2 } from 'lucide-react'
import { speak, stopSpeech } from '../audio'
import { course } from '../course'
import type { Progress, Update } from '../progress'
import { advance, initialRound, shuffle } from '../study'
import { learnedWords, recall, rememberMiss, searchWords, wordRound, words, type Study, type Word } from './practice'

interface VocabularyProps {
  p: Progress
  update: Update
  study: Study
  deck: Word[] | null
  play: (deck: Word[] | null) => void
}

const scopes = { all: 'Alle', known: 'Gelernt', starred: 'Favoriten' }
type Scope = keyof typeof scopes
const pageSize = 24

function Favorite({ it, active, update }: { it: string; active: boolean; update: Update }) {
  return (
    <button type="button" className="practice-icon practice-star" aria-pressed={active}
      aria-label={`Favorit: ${it}`} title={active ? 'Aus Favoriten entfernen' : 'Als Favorit speichern'}
      onClick={() => update(p => ({
        ...p, favorites: p.favorites.includes(it) ? p.favorites.filter(id => id !== it) : [...p.favorites, it],
      }))}>
      <Star size={23} strokeWidth={2.5} fill={active ? 'currentColor' : 'none'} aria-hidden />
    </button>
  )
}

export function Vocabulary({ p, update, study, deck, play }: VocabularyProps) {
  const learned = useMemo(() => learnedWords(p), [p.done, p.review])
  const [scope, setScope] = useState<Scope>(learned.size ? 'known' : 'all')
  const [unit, setUnit] = useState('')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(pageSize)
  const favorites = new Set(p.favorites)
  const source = words.filter(w => (!unit || w.unit === unit) &&
    (scope === 'all' || (scope === 'known' ? learned : favorites).has(w.it)))
  const selected = searchWords(source, query)
  const count = selected.length

  if (deck) return <Cards deck={deck} p={p} update={update} study={study} play={play} />

  return (
    <section className="practice-stack">
      <div className="practice-head">
        <h2>Wortschatz</h2>
        <small>{learned.size} von {words.length} gelernt</small>
      </div>
      <div className="practice-filters" role="group" aria-label="Wörter anzeigen">
        {(Object.keys(scopes) as Scope[]).map(key =>
          <button key={key} aria-pressed={scope === key} onClick={() => { setScope(key); setLimit(pageSize) }}>
            {scopes[key]}
          </button>)}
      </div>
      <div className="practice-search">
        <label>
          <Search size={20} aria-hidden />
          <input type="search" aria-label="Wörter auf Deutsch oder Italienisch suchen" placeholder="Wort suchen"
            value={query} onChange={e => { setQuery(e.target.value); setLimit(pageSize) }} />
        </label>
        <label>
          <select aria-label="Thema" value={unit} onChange={e => { setUnit(e.target.value); setLimit(pageSize) }}>
            <option value="">Alle Themen</option>
            {course.units.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <ChevronDown size={18} aria-hidden />
        </label>
      </div>
      {count ? <>
        <div className="practice-split practice-actions">
          <button className="primary" onClick={() => study('Wortschatz', wordRound(shuffle(selected)), 'practice')}>
            Wörter üben
          </button>
          <button className="secondary" onClick={() => play(shuffle(selected).slice(0, 8))}>
            <Layers size={20} aria-hidden /> Karteikarten
          </button>
        </div>
        <small role="status">{count === 1 ? '1 Eintrag' : `${count} Einträge`}
          {count > 8 && ' · 8 pro Runde'}
          {count < 5 && ` · Für die Übung ${count === 4 ? 'kommt 1 Wort' : `kommen ${5 - count} Wörter`} zum Thema dazu.`}
        </small>
        <ul className="practice-box practice-words">
          {selected.slice(0, limit).map(word =>
            <li key={word.key}>
              <button className="practice-icon practice-sound" aria-label={`Anhören: ${word.it}`}
                onClick={() => speak(word.it)}><Volume2 size={23} strokeWidth={2.5} aria-hidden /></button>
              <span><strong lang="it">{word.it}</strong><small>{word.de}</small></span>
              <Favorite it={word.it} active={favorites.has(word.it)} update={update} />
            </li>)}
        </ul>
        {count > limit && <button className="secondary" onClick={() => setLimit(limit + pageSize)}>
          Mehr anzeigen ({limit} von {count})
        </button>}
      </> : (
        <div className="practice-box practice-empty">
          <p role="status">{query.trim() || unit
            ? 'Keine Treffer für diese Auswahl.'
            : scope === 'starred'
              ? 'Tippe neben einem Wort auf den Stern, um es hier zu speichern.'
              : 'Hier findest du die Wörter aus deinen abgeschlossenen Lektionen und Übungen.'}</p>
          <button className="secondary" onClick={() => {
            setScope('all'); setQuery(''); setUnit(''); setLimit(pageSize)
          }}>Alle Wörter anzeigen</button>
        </div>
      )}
    </section>
  )
}

function Cards({ p, update, deck, play, study }: VocabularyProps & { deck: Word[] }) {
  const [round, setRound] = useState(() => initialRound(deck))
  const [typed, setTyped] = useState('')
  const [shown, setShown] = useState(false)
  const focus = useRef<HTMLHeadingElement>(null)
  const card = round.queue[0]
  const total = deck.length
  useLayoutEffect(() => {
    focus.current?.focus({ preventScroll: true })
  }, [shown, round.attempts])

  if (!card) {
    return (
      <section className="practice-box practice-empty">
        <img src="/win.webp" alt="" />
        <h2 tabIndex={-1} ref={focus}>Geschafft!</h2>
        <p>Gleich gewusst: {total - round.missed.length} von {total}. Wiederholt: {round.missed.length}.</p>
        <button className="primary" onClick={() => study('Wortschatz', wordRound(deck), 'practice')}>
          Wörter üben
        </button>
        <button className="practice-back" onClick={() => play(null)}>Zur Wortliste</button>
      </section>
    )
  }

  const result = shown ? recall(card, typed) : null
  const retry = round.missed.includes(card.key)
  function next(known: boolean) {
    stopSpeech()
    if (!known) update(prev => rememberMiss(prev, card.key))
    setRound(advance(round, known, true))
    setTyped('')
    setShown(false)
  }

  return (
    <section className="practice-stack">
      <div className="practice-head">
        <h2>Karteikarten</h2>
        <small>{round.correct} von {total} geschafft</small>
      </div>
      <progress className="practice-progress" aria-label="Karten geschafft" max={total} value={round.correct} />
      <div className="practice-box practice-card">
        <small>{retry ? 'Noch mal: Wie heißt das auf Italienisch?' : 'Wie heißt das auf Italienisch?'}</small>
        <h3 tabIndex={-1} ref={!shown ? focus : undefined}>{card.de}</h3>
        {shown && <>
          <h3 tabIndex={-1} lang="it" ref={focus}>{card.it}</h3>
          <div className="practice-controls">
            <button className="practice-icon practice-sound" aria-label="Anhören" onClick={() => speak(card.it)}>
              <Volume2 aria-hidden />
            </button>
            <button className="practice-icon practice-sound" aria-label="Langsam anhören" onClick={() => speak(card.it, true)}>
              <Turtle aria-hidden />
            </button>
            <Favorite it={card.it} active={p.favorites.includes(card.it)} update={update} />
          </div>
          <p role="status">{result === 'right' ? 'Richtig!'
            : result === 'accent' ? 'Richtig! Achte noch auf den Akzent.'
              : result === 'wrong' ? `Du hast „${typed}“ geschrieben. Die Karte kommt noch mal dran.`
                : 'Hattest du die richtige Antwort im Kopf?'}</p>
        </>}
      </div>
      {!shown ? (
        <form className="practice-stack" onSubmit={e => {
          e.preventDefault()
          setShown(true)
          if (p.settings.autoSpeak) speak(card.it)
        }}>
          <input className="practice-answer" lang="it" aria-label="Deine Antwort auf Italienisch"
            autoComplete="off" spellCheck={false} autoCorrect="off" maxLength={160} value={typed}
            onChange={e => setTyped(e.target.value)} placeholder="Laut sagen oder hier eintippen" />
          <button type="submit" className="primary">{typed.trim() ? 'Prüfen' : 'Lösung zeigen'}</button>
        </form>
      ) : result
        ? <button className="primary" onClick={() => next(result !== 'wrong')}>Weiter</button>
        : <div className="practice-split practice-actions">
          <button className="secondary" onClick={() => next(false)}><RotateCcw size={18} aria-hidden /> Noch mal</button>
          <button className="primary" onClick={() => next(true)}><Check size={20} aria-hidden /> Gewusst</button>
        </div>}
    </section>
  )
}
