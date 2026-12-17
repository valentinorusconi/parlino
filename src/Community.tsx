import { useEffect, useState } from 'react'
import { ArrowUp, ChevronRight, Copy, HeartHandshake, RefreshCw, Search, UserCheck, UserPlus, Users } from 'lucide-react'
import { api, type Learner } from './account'
import { Art, type ArtName } from './Art'
import { errorText, type Messages } from './i18n'
import { courseOf, promoteAt, weekly } from './progress'
import { LeagueBadge } from './Shell'
import { Dialog, Meter, useApp } from './ui'

export const avatars = ['fox', 'profile', 'ice', 'cup', 'bolt', 'heart', 'book', 'gem'] as const

function invitation() {
  return /^#ranglisten\?freund=([a-zA-Z0-9_]{3,24})$/.exec(location.hash)?.[1] ?? ''
}
export function Avatar({ avatar, size = 46 }: { avatar: string; size?: number }) {
  const icon = avatars.find(item => item === avatar) ?? 'fox'
  return icon === 'fox' ? <img alt="" width={size} height={size} src="/logo.webp"/> : <Art name={icon} size={size}/>
}

/** Registration and sign-in, used in a dialog and on the welcome screen. */
export function AuthForm({ t, learner, initial = 'create', done }: {
  t: Messages; learner: Pick<Learner, 'login' | 'register'>; initial?: 'create' | 'login'; done: (created: boolean) => void
}) {
  const [create, setCreate] = useState(initial === 'create')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = create ? t.auth.create : t.auth.login
  return <>
    <p>{create ? t.auth.createText : t.auth.loginText}</p>
    <form className="group" onSubmit={async e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      setBusy(true)
      setError('')
      try {
        await (create ? learner.register : learner.login)(String(data.get('username')).trim(), String(data.get('password')))
        done(create)
      } catch (error) {
        setError(errorText(t, error))
        setBusy(false)
      }
    }}>
      <label className="field">{t.auth.username}
        <input name="username" autoComplete="username" required pattern="[A-Za-z0-9_]{3,24}" maxLength={24}/>
        {create && <small className="sub">{t.auth.usernameRule}</small>}
      </label>
      <label className="field">{t.auth.password}
        <input name="password" type="password" autoComplete={create ? 'new-password' : 'current-password'} required minLength={8}/>
        {create && <small className="sub">{t.auth.passwordRule}</small>}
      </label>
      {error && <p role="alert" className="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? t.common.wait : label}</button>
    </form>
    <button disabled={busy} className="link" onClick={() => { setCreate(!create); setError('') }}>
      {create ? t.auth.haveAccount : t.auth.newAccount}
    </button>
  </>
}

export function Auth() {
  const learner = useApp()
  const { open, toast, go, t } = learner
  return <Dialog title={t.auth.both} close={() => open(null)}>
    <AuthForm t={t} learner={learner} done={created => {
      go(invitation() ? 'ranglisten' : 'profil')
      toast(created ? t.auth.ready : t.auth.welcomeBack)
    }}/>
  </Dialog>
}

interface Member {
  username: string; name: string; avatar: string; weekXp: number; xp: number; streak: number; following: boolean
}
interface Board { members: Member[]; followers: number; cheers: string[]; cheered: string[] }

function Invite({ username, close }: { username: string; close: () => void }) {
  const { t } = useApp()
  const url = `${location.origin}/#ranglisten?freund=${username}`
  const [message, setMessage] = useState('')
  return <Dialog title={t.community.invite} close={close}>
    <p>{t.community.inviteText(username)}</p>
    <label className="field">{t.community.link}
      <input readOnly value={url} onFocus={e => e.currentTarget.select()}/>
    </label>
    <button className="primary" onClick={async () => {
      try {
        await navigator.clipboard.writeText(url)
        setMessage(t.community.copied)
      } catch { setMessage(t.community.copyFailed) }
    }}><Copy size={19}/> {t.community.copy}</button>
    {message && <p role="status">{message}</p>}
    {['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) &&
      <p className="sub">{t.community.local}</p>}
  </Dialog>
}
function Members({ username, invitedBy }: { username: string; invitedBy: string }) {
  const { p, toast, t } = useApp()
  const [board, setBoard] = useState<Board>()
  const [onlyFriends, setOnlyFriends] = useState(false)
  const [query, setQuery] = useState(invitedBy === username ? '' : invitedBy)
  const [invite, setInvite] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      api<Board>(`/api/community?q=${encodeURIComponent(query.trim())}`).then(data => {
        if (active) { setBoard(data); setError('') }
      }).catch(e => { if (active) setError(errorText(t, e)) })
    }, query ? 225 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [query, refresh, t])
  async function interact(member: Member, cheer: boolean) {
    setPending(true)
    try {
      if (cheer) await api('/api/cheer', { username: member.username })
      else await api('/api/follow', { username: member.username, following: !member.following })
      toast(cheer ? t.community.cheered : member.following ? t.community.unfollowed : t.community.following(member.username))
      setRefresh(x => x + 1)
    } catch (e) { toast(errorText(t, e)) }
    finally { setPending(false) }
  }
  const members = board?.members.map(m => m.username === username ?
    { ...m, weekXp: weekly(p), name: p.name, avatar: p.avatar } : m).sort((a, b) => b.weekXp - a.weekXp) ?? []
  const filtered = members.filter(m => (!onlyFriends || m.following || m.username === username)
    && `${m.name} ${m.username}`.toLowerCase().includes(query.trim().toLowerCase()))
  const friends = members.filter(m => m.following)
  return <>
    <section className="panel group">
      <div className="spread"><h2>{t.community.weekly}</h2><button className="icon-btn" aria-label={t.community.refresh} onClick={() => setRefresh(n => n + 1)}><RefreshCw size={20}/></button></div>
      <div className="row member-filters">
        <button className={`link ${onlyFriends ? 'sub' : ''}`} aria-pressed={!onlyFriends} onClick={() => setOnlyFriends(false)}>{t.community.all}</button>
        <button className={`link ${onlyFriends ? '' : 'sub'}`} aria-pressed={onlyFriends} onClick={() => setOnlyFriends(true)}>{t.community.friends(friends.length)}</button>
        <button className="link row" onClick={() => setInvite(true)}><UserPlus size={18}/> {t.community.inviteShort}</button>
      </div>
      <label className="field"><span className="row"><Search size={18}/>{t.community.search}</span>
        <input type="search" maxLength={64} value={query} onChange={e => setQuery(e.target.value)}/></label>
      {error ? <p role="alert" className="alert">{error}</p> : !board ? <p>{t.community.loading}</p> :
        <div>{!filtered.length && <p>{t.community.none}</p>}
          {filtered.map((m, i) => {
            const me = m.username === username
            const sent = board.cheered.includes(m.username)
            return <div className="list-item member" key={m.username}>
              <span>{i + 1}</span><Avatar avatar={m.avatar} size={39}/>
              <div><b>{m.name === 'Gast' ? m.username : m.name}{me ? t.community.you : ''}</b><p className="sub"><small>@{m.username}</small></p></div>
              <strong>{m.weekXp} XP</strong>
              {!me && <div className="member-tools">
                <button disabled={pending} className="icon-btn voice" onClick={() => interact(m, false)}
                  aria-label={m.following ? t.community.unfollow(m.username) : t.community.follow(m.username)}>{m.following ? <UserCheck/> : <UserPlus/>}</button>
                <button disabled={pending || sent} className="icon-btn" onClick={() => interact(m, true)}
                  aria-label={t.community.cheer(m.username)}><HeartHandshake color={sent ? 'var(--mint)' : 'var(--red)'}/></button>
              </div>}
            </div>
          })}
        </div>}
      {board && <p className="sub">{t.community.followers(board.followers)} · {board.cheers.length ? t.community.cheersFrom(board.cheers.join(', ')) : t.community.noCheers}</p>}
    </section>
    {invite && <Invite username={username} close={() => setInvite(false)}/>}
    {friends.length > 0 && <section className="panel group">
      <h2>{t.community.together}</h2>
      {friends.map(m => <div key={m.username} className="group">
        <p>{t.community.pair(m.username, m.streak)}</p>
        <Meter value={m.weekXp + weekly(p)} max={250} label={`${m.weekXp + weekly(p)} / 250 XP`}/>
      </div>)}
    </section>}
  </>
}

export function Leagues() {
  const { p, username, go, open, t } = useApp()
  const xp = weekly(p)
  const invitedBy = invitation()
  return <div className="stack">
    <h1>{t.league.page}</h1>
    <section className="panel group">
      <div className="row"><LeagueBadge p={p} size={82}/><div>
        <h2>{t.league.name(t.league.names[p.league])}</h2><p className="sub">{t.league.week}</p>
        <b>{t.league.thisWeek(xp)}</b>
      </div></div>
      <Meter value={xp} max={promoteAt[p.league]} label={`${xp} / ${promoteAt[p.league]} XP`}/>
      <p className="row"><ArrowUp size={21} color="var(--mint)"/>
        {p.league === 4 ? t.league.top : t.league.promote(promoteAt[p.league], t.league.names[p.league + 1])}</p>
      {p.league > 0 && <p className="sub">{t.league.demote}</p>}
      {!xp && <button className="primary" onClick={() => go('lernen')}>{t.league.earn}</button>}
    </section>
    {username ? <Members key={`${username}:${invitedBy}`} username={username} invitedBy={invitedBy}/> : <section className="panel group">
      <h2 className="row"><Users/> {t.community.join}</h2>
      {invitedBy && <p>{t.community.invited(invitedBy)}</p>}
      <p>{t.community.joinText}</p>
      <button className="secondary" onClick={() => open('auth')}>{t.auth.both} <ChevronRight/></button>
    </section>}
  </div>
}

/** A monthly badge such as 2026-03, as "März 2026" in the interface language. */
function badgeMonth(badge: string, locale: string) {
  const [, year, month] = /^(\d{4})-(\d{2})$/.exec(badge) ?? []
  if (!year) return badge
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(Date.UTC(Number(year), Number(month) - 1))
}

export function Profile() {
  const { p, go, open, username, status, retry, course, t } = useApp()
  const c = courseOf(p, course.id)
  const all = Object.values(p.courses)
  const done = all.reduce((n, x) => n + x.done.length, 0)
  const gold = all.reduce((n, x) => n + x.mastered.length, 0)
  const stats: [ArtName, string, number][] = [['fire', t.profile.statLabels.streak, p.streak], ['bolt', t.profile.statLabels.xp, p.xp],
    ['book', t.profile.statLabels.lessons, c.done.length], ['cup', t.profile.statLabels.gold, c.mastered.length]]
  const achievements: [keyof Messages['profile']['names'], number, number][] = [
    ['star', done, 1], ['fire', p.best, 7], ['target', Object.values(p.days).reduce((s, d) => s + d.perfect, 0), 5],
    ['bolt', p.xp, 1000], ['cup', gold, 3],
  ]
  return <div className="stack">
    <h1>{t.profile.title}</h1>
    <div className="row user-head">
      <Avatar size={84} avatar={p.avatar}/>
      <div className="expand"><h2>{p.name === 'Gast' ? username ?? t.profile.guest : p.name}</h2><p className="sub">{username ? `@${username}` : t.profile.local}</p></div>
      <button className="link" onClick={() => go('einstellungen')}>{t.profile.edit}</button>
    </div>
    <section className="panel group">
      <h2>{t.profile.stats}</h2>
      <div className="stat-grid">{stats.map(([icon, label, value]) => <div className="row" key={icon}>
        <Art name={icon} size={36}/><div><b>{value}</b><p className="sub">{label}</p></div>
      </div>)}</div>
    </section>
    <section className="panel group">
      <header className="spread"><h2>{username ? t.profile.account : t.profile.save}</h2>
        {username && <button className="icon-btn" aria-label={t.profile.sync} onClick={retry}><RefreshCw size={19}/></button>}
      </header>
      <p className="sub">{t.status[status]}</p>
      {!username && <button className="primary" onClick={() => open('auth')}>{t.auth.both}</button>}
      <button className="secondary" onClick={() => go('ranglisten')}><Users size={20}/> {t.profile.friends}</button>
    </section>
    <section className="panel">
      <h2>{t.profile.achievements}</h2>
      {achievements.map(([icon, value, goal]) => <div className="list-item achievement" key={icon}>
        <Art name={icon} size={44}/><div><b>{t.profile.names[icon]}</b><Meter max={goal} value={value} label={`${Math.min(goal, value)} / ${goal}`}/></div>
      </div>)}
      {p.badges.map(m => <div className="row" key={m}><Art name="medal"/>{t.profile.badge(badgeMonth(m, t.locale))}</div>)}
    </section>
  </div>
}
