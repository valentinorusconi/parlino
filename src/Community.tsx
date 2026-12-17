import { useEffect, useState } from 'react'
import { ArrowUp, ChevronRight, Copy, HeartHandshake, RefreshCw, Search, UserCheck, UserPlus, Users } from 'lucide-react'
import { api } from './account'
import { Art, type ArtName } from './Art'
import { leagues, promoteAt, weekly } from './progress'
import { LeagueBadge } from './Shell'
import { Meter, Modal, useApp } from './ui'

export const avatars = ['fox', 'profile', 'ice', 'cup', 'bolt', 'heart', 'book', 'gem'] as const

function invitation() {
  return /^#ranglisten\?freund=([a-zA-Z0-9_]{3,24})$/.exec(location.hash)?.[1] ?? ''
}
export function Avatar({ avatar, size = 46 }: { avatar: string; size?: number }) {
  const icon = avatars.find(item => item === avatar) ?? 'fox'
  return icon === 'fox' ? <img alt="" width={size} height={size} src="/icon-192.png"/> : <Art name={icon} size={size}/>
}

export function Auth() {
  const { login, register, open, toast, go } = useApp()
  const [create, setCreate] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = create ? 'Konto erstellen' : 'Anmelden'
  return <Modal title={label} close={() => { if (!busy) open(null) }}>
    <p>{create ? 'Speichere deinen Lernfortschritt und lerne mit Freunden. Dein Name und deine Punktzahl sind für andere Mitglieder sichtbar.' :
      'Melde dich an, um mit deinem gespeicherten Fortschritt weiterzulernen.'}</p>
    <form className="group" onSubmit={async e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      setBusy(true)
      setError('')
      try {
        await (create ? register : login)(String(data.get('username')).trim(), String(data.get('password')))
        go(invitation() ? 'ranglisten' : 'profil')
        toast(create ? 'Dein Konto ist bereit!' : 'Willkommen zurück!')
      } catch (error) { setError((error as Error).message); setBusy(false) }
    }}>
      <label className="field">Nutzername
        <input name="username" autoComplete="username" required pattern="[A-Za-z0-9_]{3,24}" maxLength={24}/>
        {create && <small className="sub">3–24 Zeichen: A–Z, a–z, Ziffern und _</small>}
      </label>
      <label className="field">Passwort
        <input name="password" type="password" autoComplete={create ? 'new-password' : 'current-password'} required minLength={8}/>
        {create && <small className="sub">Mindestens 8 Zeichen</small>}
      </label>
      {error && <p role="alert" className="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Einen Moment …' : label}</button>
    </form>
    <button disabled={busy} className="link" onClick={() => { setCreate(!create); setError('') }}>
      {create ? 'Ich habe schon ein Konto' : 'Neues Konto erstellen'}
    </button>
  </Modal>
}

interface Member {
  username: string; name: string; avatar: string; weekXp: number; xp: number; streak: number; following: boolean
}
interface Board { members: Member[]; followers: number; cheers: string[]; cheered: string[] }

function Invite({ username, close }: { username: string; close: () => void }) {
  const url = `${location.origin}/#ranglisten?freund=${username}`
  const [message, setMessage] = useState('')
  return <Modal title="Freunde einladen" close={close}>
    <p>Teile deinen Link. Wer ihn öffnet, findet dich unter @{username} und kann dir folgen.</p>
    <label className="field">Einladungslink
      <input readOnly value={url} onFocus={e => e.currentTarget.select()}/>
    </label>
    <button className="primary" onClick={async () => {
      try {
        await navigator.clipboard.writeText(url)
        setMessage('Einladungslink kopiert!')
      } catch { setMessage('Markiere den Link oben und kopiere ihn von Hand.') }
    }}><Copy size={19}/> Link kopieren</button>
    {message && <p role="status">{message}</p>}
    {['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) &&
      <p className="sub">Diese lokale Adresse funktioniert nur auf diesem Gerät.</p>}
  </Modal>
}
function Members({ username, invitedBy }: { username: string; invitedBy: string }) {
  const { p, toast } = useApp()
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
      }).catch(e => { if (active) setError(e.message) })
    }, query ? 225 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [query, refresh])
  async function interact(member: Member, cheer: boolean) {
    setPending(true)
    try {
      if (cheer) await api('/api/cheer', { username: member.username })
      else await api('/api/follow', { username: member.username, following: !member.following })
      toast(cheer ? 'Anfeuerung gesendet!' : member.following ? 'Entfolgt' : `Du folgst jetzt ${member.username}.`)
      setRefresh(x => x + 1)
    } catch (e) { toast((e as Error).message) }
    finally { setPending(false) }
  }
  const members = board?.members.map(m => m.username === username ?
    { ...m, weekXp: weekly(p), name: p.name, avatar: p.avatar } : m).sort((a,b) => b.weekXp-a.weekXp) ?? []
  const filtered = members.filter(m => (!onlyFriends || m.following || m.username === username)
    && `${m.name} ${m.username}`.toLowerCase().includes(query.trim().toLowerCase()))
  const friends = members.filter(m => m.following)
  return <>
    <section className="panel group">
      <div className="spread"><h2>Wochenrangliste</h2><button className="icon-btn" aria-label="Aktualisieren" onClick={() => setRefresh(n => n+1)}><RefreshCw size={20}/></button></div>
      <div className="row member-filters">
        <button className={`link ${onlyFriends ? 'sub' : ''}`} aria-pressed={!onlyFriends} onClick={() => setOnlyFriends(false)}>Alle</button>
        <button className={`link ${onlyFriends ? '' : 'sub'}`} aria-pressed={onlyFriends} onClick={() => setOnlyFriends(true)}>Freunde ({friends.length})</button>
        <button className="link row" onClick={() => setInvite(true)}><UserPlus size={18}/> Einladen</button>
      </div>
      <label className="field"><span className="row"><Search size={18}/>Personen suchen</span>
        <input type="search" maxLength={64} value={query} onChange={e => setQuery(e.target.value)}/></label>
      {error ? <p role="alert" className="alert">{error}</p> : !board ? <p>Lade Rangliste …</p> :
        <div>{!filtered.length && <p>Keine Treffer. Versuche einen anderen Namen.</p>}
          {filtered.map((m, i) => {
            const me = m.username === username
            const sent = board.cheered.includes(m.username)
            return <div className="list-item member" key={m.username}>
              <span>{i+1}</span><Avatar avatar={m.avatar} size={39}/>
              <div><b>{m.name === 'Gast' ? m.username : m.name}{me ? ' (du)' : ''}</b><p className="sub"><small>@{m.username}</small></p></div>
              <strong>{m.weekXp} XP</strong>
              {!me && <div className="member-tools">
                <button disabled={pending} className="icon-btn voice" onClick={() => interact(m,false)}
                  aria-label={`${m.username} ${m.following ? 'entfolgen' : 'folgen'}`}>{m.following ? <UserCheck/> : <UserPlus/>}</button>
                <button disabled={pending || sent} className="icon-btn" onClick={() => interact(m,true)}
                  aria-label={`${m.username} anfeuern`}><HeartHandshake color={sent ? 'var(--mint)' : 'var(--red)'}/></button>
              </div>}
            </div>
          })}
        </div>}
      {board && <p className="sub">{board.followers} Follower · {board.cheers.length ? `Angefeuert von ${board.cheers.join(', ')}` : 'Noch keine Anfeuerungen diese Woche.'}</p>}
    </section>
    {invite && <Invite username={username} close={() => setInvite(false)}/>}
    {friends.length > 0 && <section className="panel group">
      <h2>Wochenziel mit Freunden</h2>
      {friends.map(m => <div key={m.username} className="group">
        <p>Du und @{m.username} · {m.streak} Tage Streak</p>
        <Meter value={m.weekXp + weekly(p)} max={250} label={`${m.weekXp + weekly(p)} / 250 XP`}/>
      </div>)}
    </section>}
  </>
}

export function Leagues() {
  const { p, username, go, open } = useApp()
  const xp = weekly(p)
  const invitedBy = invitation()
  return <div className="stack">
    <h1>Ranglisten</h1>
    <section className="panel group">
      <div className="row"><LeagueBadge p={p} size={82}/><div>
        <h2>{leagues[p.league]}-Liga</h2><p className="sub">Montag bis Sonntag</p>
        <b>{xp} XP diese Woche</b>
      </div></div>
      <Meter value={xp} max={promoteAt[p.league]} label={`${xp} / ${promoteAt[p.league]} XP`}/>
      <p className="row"><ArrowUp size={21} color="var(--mint)"/>
        {p.league === 4 ? 'Du bist in der höchsten Liga!' : `Ab ${promoteAt[p.league]} XP steigst du am Montag in die ${leagues[p.league+1]}-Liga auf.`}</p>
      {p.league > 0 && <p className="sub">Unter 30 XP steigst du eine Liga ab.</p>}
      {!xp && <button className="primary" onClick={() => go('lernen')}>XP sammeln</button>}
    </section>
    {username ? <Members key={`${username}:${invitedBy}`} username={username} invitedBy={invitedBy}/> : <section className="panel group">
      <h2 className="row"><Users/> Gemeinsam lernen</h2>
      {invitedBy && <p>Melde dich an, um @{invitedBy} zu finden.</p>}
      <p>Erstelle ein Konto, um die Wochenrangliste zu sehen, Freunden zu folgen und euch gegenseitig anzufeuern.</p>
      <button className="secondary" onClick={() => open('auth')}>Konto erstellen oder anmelden <ChevronRight/></button>
    </section>}
  </div>
}

export function Profile() {
  const { p, go, open, username, status, retry } = useApp()
  const stats: [ArtName, string, number][] = [['fire','Tage Streak',p.streak], ['bolt','XP insgesamt',p.xp],
    ['book','Lektionen im Kurs',p.done.length], ['cup','Goldstufen',p.mastered.length]]
  const achievements: [ArtName, string, number, number][] = [
    ['star','Erste Schritte', p.done.length, 1], ['fire','Eine Woche am Stück',p.best,7],
    ['target','Treffsicher',Object.values(p.days).reduce((s,d) => s + d.perfect,0),5],
    ['bolt','Tausendsassa', p.xp,1000], ['cup','Auf Goldkurs',p.mastered.length,3],
  ]
  return <div className="stack">
    <h1>Profil</h1>
    <div className="row user-head">
      <Avatar size={84} avatar={p.avatar}/>
      <div className="expand"><h2>{username && p.name === 'Gast' ? username : p.name}</h2><p className="sub">{username ? `@${username}` : 'Lokales Profil'}</p></div>
      <button className="link" onClick={() => go('einstellungen')}>Bearbeiten</button>
    </div>
    <section className="panel group">
      <h2>Deine Statistik</h2>
      <div className="stat-grid">{stats.map(([icon, label, value]) => <div className="row" key={icon}>
        <Art name={icon} size={36}/><div><b>{value}</b><p className="sub">{label}</p></div>
      </div>)}</div>
    </section>
    <section className="panel group">
      <header className="spread"><h2>{username ? 'Dein Konto' : 'Fortschritt sichern'}</h2>
        {username && <button className="icon-btn" aria-label="Synchronisieren" onClick={retry}><RefreshCw size={19}/></button>}
      </header>
      <p className="sub">{status}</p>
      {!username && <button className="primary" onClick={() => open('auth')}>Konto erstellen oder anmelden</button>}
      <button className="secondary" onClick={() => go('ranglisten')}><Users size={20}/> Freunde & Rangliste</button>
    </section>
    <section className="panel">
      <h2>Erfolge</h2>
      {achievements.map(([icon, label, value, goal]) => <div className="list-item achievement" key={icon}>
        <Art name={icon} size={44}/><div><b>{label}</b><Meter max={goal} value={value} label={`${Math.min(goal, value)} / ${goal}`}/></div>
      </div>)}
      {p.badges.map(m => <div className="row" key={m}><Art name="medal"/>Monatsabzeichen · {m}</div>)}
    </section>
  </div>
}
