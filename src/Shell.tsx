import { useState, type ReactNode } from 'react'
import { Check, ChevronRight, Settings2, Snowflake } from 'lucide-react'
import { Art, type ArtName } from './Art'
import { daily, claimQuest, dateKey, leagues, monthlyQuests, promoteAt, quests, weekly, type Progress } from './progress'
import { Meter, type Page, useApp, Voice } from './ui'
import { chime } from './study'
import './shell.css'

export const links = [
  ['lernen', 'home', 'Lernen'], ['ueben', 'practice', 'Üben'], ['ranglisten', 'cup', 'Ranglisten'],
  ['missionen', 'target', 'Missionen'], ['shop', 'shop', 'Shop'], ['profil', 'profile', 'Profil'],
] as const

function Nav({ page }: { page: Page }) {
  const { go, open, p } = useApp()
  const d = daily(p)
  const reward = quests.some(q => !d.claimed.includes(q.id) && d[q.id] >= q.target)
  return <nav className="sidebar" aria-label="Hauptmenü">
    <button className="logo" aria-label="Parlino – Lernen" onClick={() => go('lernen')}>
      <img src="/icon-192.png" alt=""/>parlino
    </button>
    {links.map(([id, icon, label]) => <button key={id} aria-label={label}
      className={`nav-item nav-${id}`} title={label} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>
      <Art name={icon} size={34}/><span>{label}</span>
      {id === 'missionen' && reward && <i className="reward-dot" aria-label="Belohnung verfügbar"/>}
    </button>)}
    <button className="nav-item nav-more" title="Mehr" aria-label="Mehr" onClick={() => open('more')}
      aria-current={page === 'einstellungen' ? 'page' : undefined}>
      <Art name="more" size={34}/><span>Mehr</span>
    </button>
    <button className="nav-item nav-settings" onClick={() => go('einstellungen')} aria-label="Einstellungen">
      <Settings2 strokeWidth={2.6} size={26}/><span>Einstellungen</span>
    </button>
  </nav>
}
function Stats() {
  const { p, open, go } = useApp()
  return <div className="stats">
    <button title="Italienisch" aria-label="Italienisch" onClick={() => open('course')}><Art name="flag" size={35}/></button>
    <button className="fire" title="Streak" aria-label={`${p.streak} ${p.streak === 1 ? 'Tag' : 'Tage'} Streak`} onClick={() => open('streak')}><Art name="fire" size={30}/>{p.streak}</button>
    <button className="gems" title="Edelsteine" aria-label={`${p.gems} Edelsteine`} onClick={() => go('shop')}><Art name="gem" size={29}/>{p.gems}</button>
    <button className="hearts" title="Herzen" aria-label={`${p.hearts} ${p.hearts === 1 ? 'Herz' : 'Herzen'}`} onClick={() => open('hearts')}><Art name="heart" size={31}/>{p.hearts}</button>
  </div>
}

export function Quests({ short = false }: { short?: boolean }) {
  const { p, go, update, toast } = useApp()
  const d = daily(p)
  return <section className="panel quests">
    <header className="spread"><h2>Tagesmissionen</h2>
      {short && <button className="link" onClick={() => go('missionen')}>Alle ansehen</button>}
    </header>
    {quests.map(q => {
      const claimed = d.claimed.includes(q.id)
      const progress = Math.min(d[q.id], q.target)
      const ready = !claimed && progress === q.target
      return <button className={`quest ${ready ? 'earn' : ''}`} key={q.id} onClick={() => {
        if (ready) {
          update(p => claimQuest(p, q.id))
          if (p.settings.sound) chime('win')
          toast(`+${q.reward} Edelsteine`)
        } else if (claimed) toast('Du hast deine Belohnung schon abgeholt.')
        else if (short) go('missionen')
        else go('lernen')
      }}>
        <Art name={q.icon} size={42}/>
        <div className="expand">
          <div>{q.label}</div>
          <div className="quest-meter">
            <Meter value={progress} max={q.target} label={ready ? 'Abholen' : `${progress} / ${q.target}`}/>
            {claimed ? <Check className="claimed" size={28} strokeWidth={4}/> : <Art name="chest" size={34}/>}
          </div>
          {!short && <small className="sub">{claimed ? 'Abgeholt' : `Belohnung: ${q.reward} Edelsteine`}</small>}
        </div>
      </button>
    })}
  </section>
}

export function LeagueBadge({ p, size = 68 }: { p: Progress; size?: number }) {
  return <Art name="shield" size={size} className={`league-${p.league}`}/>
}
function LeagueCard() {
  const { p, go } = useApp()
  const xp = weekly(p)
  return <section className="panel league-card">
    <header className="spread"><h2>{leagues[p.league]}-Liga</h2>
      <button className="link" onClick={() => go('ranglisten')}>Liga ansehen</button>
    </header>
    <button className="row" onClick={() => go('ranglisten')}>
      <LeagueBadge p={p} size={65}/>
      <p>{!xp ? 'Schließe eine Lektion ab, um in der Liga mitzumachen.' :
        xp >= promoteAt[p.league] ? `Klasse! Du hast diese Woche ${xp} XP erreicht.` :
          `${xp} XP diese Woche. Noch ${promoteAt[p.league] - xp} XP bis zum ${p.league === 4 ? 'Wochenziel' : 'Aufstieg'}!`}</p>
    </button>
  </section>
}
const specials: [string, string, ArtName][] = [
  ['la bandiera', 'die Flagge', 'flag'], ['la casa', 'das Haus', 'home'], ['il libro', 'das Buch', 'book'],
  ['il cuore', 'das Herz', 'heart'], ['la coppa', 'der Pokal', 'cup'], ['il negozio', 'das Geschäft', 'shop'],
  ['il fuoco', 'das Feuer', 'fire'], ['il gelato', 'das Eis', 'ice'], ['la medaglia', 'die Medaille', 'medal'],
]
export function WordCard() {
  const [offset, setOffset] = useState(0)
  const [it, de, icon] = specials[(new Date().getDate() - 1 + offset) % specials.length]
  return <section className="panel word">
    <header className="spread"><h2>{offset === 0 ? 'Wort des Tages' : 'Mehr Wörter'}</h2>
      <button className="icon-btn" aria-label="Nächstes Wort" onClick={() => setOffset((offset + 1) % specials.length)}><ChevronRight strokeWidth={3} size={22}/></button>
    </header>
    <div className="row">
      <Art name={icon} size={64}/>
      <div className="expand"><b lang="it">{it}</b><p className="sub">{de}</p></div>
      <Voice text={it}/>
    </div>
  </section>
}
export function Calendar() {
  const { p } = useApp()
  const today = new Date()
  return <div className="calendar">
    {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((label, i) => {
      const key = dateKey(today.getTime(), i - (today.getDay() + 6) % 7)
      return <div key={label} className={key === dateKey() ? 'today' : ''}>{label}
        <span>{p.days[key]?.lessons ? <Art name="fire" size={26}/> :
          p.frozen.includes(key) ? <Snowflake color="var(--sky)" size={23}/> : Number(key.slice(-2))}</span>
      </div>
    })}
  </div>
}
export function Missions() {
  const { p, open } = useApp()
  const current = monthlyQuests(p)
  const month = new Date().toLocaleString('de', { month: 'long' })
  const xp = daily(p).xp
  return <div className="stack">
    <h1>Missionen</h1>
    <section className="panel group">
      <header className="spread"><h2>Dein Tagesziel</h2><button className="link" onClick={() => open('setup')}>Ändern</button></header>
      <div className="row"><Art name="bolt" size={44}/><div className="expand"><Meter max={p.settings.goal} value={xp} label={`${xp} / ${p.settings.goal} XP`}/></div></div>
      <Calendar/>
    </section>
    <Quests/>
    <section className="panel row">
      <Art name="medal" size={72}/>
      <div className="expand group"><h2>{month}-Abzeichen</h2>
        <p>{current >= 20 ? 'Geschafft! Dein Abzeichen ist jetzt im Profil.' : `Schließe im ${month} 20 Tagesmissionen ab.`}</p>
        <Meter value={current} max={20} label={`${Math.min(20, current)} / 20`}/>
      </div>
    </section>
    <WordCard/>
  </div>
}
export function Shell({ page, children }: { page: Page; children: ReactNode }) {
  const { go, open } = useApp()
  return <div className="shell">
    <Nav page={page}/>
    <div className="workspace">
      <main className={`workspace-center ${page === 'lernen' ? 'learn' : 'inside'}`}>{children}</main>
      <aside className="rail" aria-label="Dein Fortschritt">
        <Stats/>
        <div className="rail-panels">
          {page !== 'missionen' && <Quests short/>}
          {page !== 'ranglisten' && <LeagueCard/>}
          {page !== 'missionen' && <WordCard/>}
          <footer className="rail-links">
            <button onClick={() => open('about')}>Über Parlino</button>
            <button onClick={() => go('einstellungen')}>Einstellungen</button>
            <button onClick={() => open('course')}>Kurs</button>
          </footer>
        </div>
      </aside>
    </div>
  </div>
}
