import { useState, type ReactNode } from 'react'
import { Check, ChevronRight, Settings2, Snowflake } from 'lucide-react'
import { Art, flags } from './Art'
import { daily, claimQuest, dateKey, monthlyQuests, promoteAt, quests, weekly, type Progress } from './progress'
import { Meter, type Page, useApp, Voice } from './ui'
import { chime } from './study'
import './shell.css'

export const links = [
  ['lernen', 'home', 'learn'], ['ueben', 'practice', 'practice'], ['ranglisten', 'cup', 'leagues'],
  ['missionen', 'target', 'quests'], ['shop', 'shop', 'shop'], ['profil', 'profile', 'profile'],
] as const

function Nav({ page }: { page: Page }) {
  const { go, open, p, t } = useApp()
  const d = daily(p)
  const reward = quests.some(q => !d.claimed.includes(q.id) && d[q.id] >= q.target)
  return <nav className="sidebar" aria-label={t.nav.menu}>
    <button className="logo" aria-label={t.nav.home} onClick={() => go('lernen')}>
      <img src="/logo.webp" alt=""/>parlino
    </button>
    {links.map(([id, icon, key]) => {
      const dot = id === 'missionen' && reward
      // The button's own label hides anything inside it from screen readers, so name the dot here.
      return <button key={id} aria-label={dot ? `${t.nav[key]}, ${t.nav.reward}` : t.nav[key]}
        className={`nav-item nav-${id}`} title={t.nav[key]} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>
        <Art name={icon} size={34}/><span>{t.nav[key]}</span>
        {dot && <i className="reward-dot"/>}
      </button>
    })}
    <button className="nav-item nav-more" title={t.nav.more} aria-label={t.nav.more} onClick={() => open('more')}
      aria-current={page === 'einstellungen' ? 'page' : undefined}>
      <Art name="more" size={34}/><span>{t.nav.more}</span>
    </button>
    <button className="nav-item nav-settings" onClick={() => go('einstellungen')} aria-label={t.nav.settings}>
      <Settings2 strokeWidth={2.6} size={26}/><span>{t.nav.settings}</span>
    </button>
  </nav>
}
function Stats() {
  const { p, open, go, course, t } = useApp()
  const language = t.names[course.to]
  return <div className="stats">
    <button title={language} aria-label={language} onClick={() => open('course')}><Art name={flags[course.to]} size={35}/></button>
    <button className="fire" title={t.common.streakDays(p.streak)} aria-label={t.common.streakDays(p.streak)} onClick={() => open('streak')}><Art name="fire" size={30}/>{p.streak}</button>
    <button className="gems" title={t.common.gems(p.gems)} aria-label={t.common.gems(p.gems)} onClick={() => go('shop')}><Art name="gem" size={29}/>{p.gems}</button>
    <button className="hearts" title={t.common.hearts(p.hearts)} aria-label={t.common.hearts(p.hearts)} onClick={() => open('hearts')}><Art name="heart" size={31}/>{p.hearts}</button>
  </div>
}

export function Quests({ short = false }: { short?: boolean }) {
  const { p, go, update, toast, t } = useApp()
  const d = daily(p)
  return <section className="panel quests">
    <header className="spread"><h2>{t.quests.title}</h2>
      {short && <button className="link" onClick={() => go('missionen')}>{t.quests.all}</button>}
    </header>
    {quests.map(q => {
      const claimed = d.claimed.includes(q.id)
      const progress = Math.min(d[q.id], q.target)
      const ready = !claimed && progress === q.target
      return <button className={`quest ${ready ? 'earn' : ''}`} key={q.id} onClick={() => {
        if (ready) {
          update(p => claimQuest(p, q.id))
          if (p.settings.sound) chime('win')
          toast(t.common.gemsEarned(q.reward))
        } else if (claimed) toast(t.quests.already)
        else if (short) go('missionen')
        else go('lernen')
      }}>
        <Art name={q.icon} size={42}/>
        <div className="expand">
          <div>{t.quests.label[q.id](q.target)}</div>
          <div className="quest-meter">
            <Meter value={progress} max={q.target} label={ready ? t.quests.claim : `${progress} / ${q.target}`}/>
            {claimed ? <Check className="claimed" size={28} strokeWidth={4}/> : <Art name="chest" size={34}/>}
          </div>
          {!short && <small className="sub">{claimed ? t.quests.claimed : t.quests.reward(q.reward)}</small>}
        </div>
      </button>
    })}
  </section>
}

export function LeagueBadge({ p, size = 68 }: { p: Progress; size?: number }) {
  return <Art name="shield" size={size} className={`league-${p.league}`}/>
}
function LeagueCard() {
  const { p, go, t } = useApp()
  const xp = weekly(p)
  return <section className="panel league-card">
    <header className="spread"><h2>{t.league.name(t.league.names[p.league])}</h2>
      <button className="link" onClick={() => go('ranglisten')}>{t.league.view}</button>
    </header>
    <button className="row" onClick={() => go('ranglisten')}>
      <LeagueBadge p={p} size={65}/>
      <p>{!xp ? t.league.join : xp >= promoteAt[p.league] ? t.league.reached(xp) :
        t.league.toGo(xp, promoteAt[p.league] - xp, p.league === 4)}</p>
    </button>
  </section>
}
export function WordCard() {
  const { course, t } = useApp()
  const [offset, setOffset] = useState(0)
  const [phrase, meaning, picture] = course.daily[(new Date().getDate() - 1 + offset) % course.daily.length]
  const icon = picture === 'flag' ? flags[course.to] : picture
  return <section className="panel word">
    <header className="spread"><h2>{offset === 0 ? t.word.title : t.word.more}</h2>
      <button className="icon-btn" aria-label={t.word.next} onClick={() => setOffset((offset + 1) % course.daily.length)}><ChevronRight strokeWidth={3} size={22}/></button>
    </header>
    <div className="row">
      <Art name={icon} size={64}/>
      <div className="expand"><b lang={course.to}>{phrase}</b><p className="sub">{meaning}</p></div>
      <Voice text={phrase}/>
    </div>
  </section>
}
export function Calendar() {
  const { p, t } = useApp()
  const today = new Date()
  return <div className="calendar">
    {t.weekdays.map((label, i) => {
      const key = dateKey(today.getTime(), i - (today.getDay() + 6) % 7)
      return <div key={label} className={key === dateKey() ? 'today' : ''}>{label}
        <span>{p.days[key]?.lessons ? <Art name="fire" size={26}/> :
          p.frozen.includes(key) ? <Snowflake color="var(--sky)" size={23}/> : Number(key.slice(-2))}</span>
      </div>
    })}
  </div>
}
export function Missions() {
  const { p, open, t } = useApp()
  const current = monthlyQuests(p)
  const month = new Date().toLocaleString(t.locale, { month: 'long' })
  const xp = daily(p).xp
  return <div className="stack">
    <h1>{t.quests.page}</h1>
    <section className="panel group">
      <header className="spread"><h2>{t.quests.goal}</h2><button className="link" onClick={() => open('setup')}>{t.quests.change}</button></header>
      <div className="row"><Art name="bolt" size={44}/><div className="expand"><Meter max={p.settings.goal} value={xp} label={`${xp} / ${p.settings.goal} XP`}/></div></div>
      <Calendar/>
    </section>
    <Quests/>
    <section className="panel row">
      <Art name="medal" size={72}/>
      <div className="expand group"><h2>{t.quests.badge(month)}</h2>
        <p>{current >= 20 ? t.quests.badgeDone : t.quests.badgeTodo(month)}</p>
        <Meter value={current} max={20} label={`${Math.min(20, current)} / 20`}/>
      </div>
    </section>
    <WordCard/>
  </div>
}
export function Shell({ page, children }: { page: Page; children: ReactNode }) {
  const { go, open, t } = useApp()
  return <div className="shell">
    <Nav page={page}/>
    <div className="workspace">
      <main className={`workspace-center ${page === 'lernen' ? 'learn' : 'inside'}`}>{children}</main>
      <aside className="rail" aria-label={t.nav.progress}>
        <Stats/>
        <div className="rail-panels">
          {page !== 'missionen' && <Quests short/>}
          {page !== 'ranglisten' && <LeagueCard/>}
          {page !== 'missionen' && <WordCard/>}
          <footer className="rail-links">
            <button onClick={() => open('about')}>{t.nav.about}</button>
            <button onClick={() => go('einstellungen')}>{t.nav.settings}</button>
            <button onClick={() => open('course')}>{t.nav.courses}</button>
          </footer>
        </div>
      </aside>
    </div>
  </div>
}
