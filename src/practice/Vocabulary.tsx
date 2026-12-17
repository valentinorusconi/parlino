import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Layers, RotateCcw, Search, Star, Turtle, Volume2 } from 'lucide-react'
import { speak, stopSpeech } from '../audio'
import type { Messages } from '../i18n'
import { rememberMiss, toggleFavorite, type Update } from '../progress'
import { advance, initialRound, shuffle } from '../study'
import { learnedWords, recall, searchWords, wordRound, type Deck, type State, type Study, type Word } from './practice'

interface VocabularyProps {
  state: State & { favorites: string[] }
  update: Update
  study: Study
  d: Deck
  t: Messages
  cards: Word[] | null
  play: (cards: Word[] | null) => void
}

const scopes = ['all', 'known', 'starred'] as const
type Scope = typeof scopes[number]
const pageSize = 24

function Favorite({ phrase, active, update, course, t }: { phrase: string; active: boolean; update: Update; course: string; t: Messages }) {
  return (
    <button type="button" className="practice-icon practice-star" aria-pressed={active}
      aria-label={t.vocab.favorite(phrase)} title={active ? t.vocab.unstar : t.vocab.star}
      onClick={() => update(p => toggleFavorite(p, course, phrase))}>
      <Star size={23} strokeWidth={2.5} fill={active ? 'currentColor' : 'none'} aria-hidden />
    </button>
  )
}

export function Vocabulary({ state, update, study, d, t, cards, play }: VocabularyProps) {
  const learned = useMemo(() => learnedWords(d, state), [d, state])
  const [scope, setScope] = useState<Scope>(learned.size ? 'known' : 'all')
  const [unit, setUnit] = useState('')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(pageSize)
  const { course, words } = d
  const favorites = new Set(state.favorites)
  const source = words.filter(w => (!unit || w.unit === unit) &&
    (scope === 'all' || (scope === 'known' ? learned : favorites).has(w.phrase)))
  const selected = searchWords(source, query)
  const count = selected.length

  if (cards) return <Cards cards={cards} state={state} update={update} study={study} play={play} d={d} t={t} />

  return (
    <section className="practice-stack">
      <div className="practice-head">
        <h2>{t.practice.words}</h2>
        <small>{t.vocab.learned(learned.size, words.length)}</small>
      </div>
      <div className="practice-filters" role="group" aria-label={t.vocab.show}>
        {scopes.map(key =>
          <button key={key} aria-pressed={scope === key} onClick={() => { setScope(key); setLimit(pageSize) }}>
            {t.vocab.scopes[key]}
          </button>)}
      </div>
      <div className="practice-search">
        <label>
          <Search size={20} aria-hidden />
          <input type="search" aria-label={t.vocab.searchLabel} placeholder={t.vocab.search}
            value={query} onChange={e => { setQuery(e.target.value); setLimit(pageSize) }} />
        </label>
        <label>
          <select aria-label={t.vocab.topic} value={unit} onChange={e => { setUnit(e.target.value); setLimit(pageSize) }}>
            <option value="">{t.vocab.allTopics}</option>
            {course.units.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <ChevronDown size={18} aria-hidden />
        </label>
      </div>
      {count ? <>
        <div className="practice-split practice-actions">
          <button className="primary" onClick={() => study(t.practice.words, wordRound(d, shuffle(selected)), 'practice')}>
            {t.vocab.practice}
          </button>
          <button className="secondary" onClick={() => play(shuffle(selected).slice(0, 8))}>
            <Layers size={20} aria-hidden /> {t.vocab.cards}
          </button>
        </div>
        <small role="status">{t.vocab.entries(count)}
          {count > 8 && t.vocab.perRound}
          {count < 5 && t.vocab.added(5 - count)}
        </small>
        <ul className="practice-box practice-words">
          {selected.slice(0, limit).map(word =>
            <li key={word.key}>
              <button className="practice-icon practice-sound" aria-label={t.common.listenTo(word.phrase)}
                onClick={() => speak(word.phrase)}><Volume2 size={23} strokeWidth={2.5} aria-hidden /></button>
              <span><strong lang={course.to}>{word.phrase}</strong><small>{word.meaning}</small></span>
              <Favorite phrase={word.phrase} active={favorites.has(word.phrase)} update={update} course={course.id} t={t} />
            </li>)}
        </ul>
        {count > limit && <button className="secondary" onClick={() => setLimit(limit + pageSize)}>
          {t.vocab.showMore(limit, count)}
        </button>}
      </> : (
        <div className="practice-box practice-empty">
          <p role="status">{query.trim() || unit ? t.vocab.none : scope === 'starred' ? t.vocab.noneStarred : t.vocab.noneKnown}</p>
          <button className="secondary" onClick={() => {
            setScope('all'); setQuery(''); setUnit(''); setLimit(pageSize)
          }}>{t.vocab.showAll}</button>
        </div>
      )}
    </section>
  )
}

function Cards({ state, update, cards, play, study, d, t }: Omit<VocabularyProps, 'cards'> & { cards: Word[] }) {
  const [round, setRound] = useState(() => initialRound(cards))
  const [typed, setTyped] = useState('')
  const [shown, setShown] = useState(false)
  const focus = useRef<HTMLHeadingElement>(null)
  const card = round.queue[0]
  const total = cards.length
  const { course } = d
  useLayoutEffect(() => {
    focus.current?.focus({ preventScroll: true })
  }, [shown, round.attempts])

  if (!card) {
    return (
      <section className="practice-box practice-empty">
        <img src="/win.webp" alt="" />
        <h2 tabIndex={-1} ref={focus}>{t.vocab.done}</h2>
        <p>{t.vocab.score(total - round.missed.length, total, round.missed.length)}</p>
        <button className="primary" onClick={() => study(t.practice.words, wordRound(d, cards), 'practice')}>
          {t.vocab.practice}
        </button>
        <button className="practice-back" onClick={() => play(null)}>{t.vocab.toList}</button>
      </section>
    )
  }

  const result = shown ? recall(d, card, typed) : null
  const retry = round.missed.includes(card.key)
  function next(known: boolean) {
    stopSpeech()
    if (!known) update(prev => rememberMiss(prev, course.id, card.key))
    setRound(advance(round, known, true))
    setTyped('')
    setShown(false)
  }

  return (
    <section className="practice-stack">
      <div className="practice-head">
        <h2>{t.vocab.cardsTitle}</h2>
        <small>{t.vocab.progress(round.correct, total)}</small>
      </div>
      <progress className="practice-progress" aria-label={t.vocab.cardsDone} max={total} value={round.correct} />
      <div className="practice-box practice-card">
        <small>{retry ? t.vocab.askAgain(course.to) : t.vocab.ask(course.to)}</small>
        <h3 tabIndex={-1} ref={!shown ? focus : undefined}>{card.meaning}</h3>
        {shown && <>
          <h3 tabIndex={-1} lang={course.to} ref={focus}>{card.phrase}</h3>
          <div className="practice-controls">
            <button className="practice-icon practice-sound" aria-label={t.common.listen} onClick={() => speak(card.phrase)}>
              <Volume2 aria-hidden />
            </button>
            <button className="practice-icon practice-sound" aria-label={t.common.slow} onClick={() => speak(card.phrase, true)}>
              <Turtle aria-hidden />
            </button>
            <Favorite phrase={card.phrase} active={state.favorites.includes(card.phrase)} update={update} course={course.id} t={t} />
          </div>
          <p role="status">{result === 'right' ? t.vocab.right
            : result === 'accent' || result === 'typo' ? t.vocab.accent
              : result === 'wrong' ? t.vocab.wrong(typed)
                : t.vocab.knewIt}</p>
        </>}
      </div>
      {!shown ? (
        <form className="practice-stack" onSubmit={e => {
          e.preventDefault()
          setShown(true)
          speak(card.phrase)
        }}>
          <input className="practice-answer" lang={course.to} aria-label={t.vocab.answer(course.to)}
            autoComplete="off" spellCheck={false} autoCorrect="off" maxLength={160} value={typed}
            onChange={e => setTyped(e.target.value)} placeholder={t.vocab.placeholder} />
          <button type="submit" className="primary">{typed.trim() ? t.vocab.check : t.vocab.reveal}</button>
        </form>
      ) : result
        ? <button className="primary" onClick={() => next(result !== 'wrong')}>{t.common.next}</button>
        : <div className="practice-split practice-actions">
          <button className="secondary" onClick={() => next(false)}><RotateCcw size={18} aria-hidden /> {t.vocab.again}</button>
          <button className="primary" onClick={() => next(true)}><Check size={20} aria-hidden /> {t.vocab.knew}</button>
        </div>}
    </section>
  )
}
