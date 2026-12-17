import { useEffect, useState } from 'react'
import { Bell, ChevronRight, Download, Info, KeyRound, LogOut, Map, Settings2, Snowflake, Timer, Trash2, Upload } from 'lucide-react'
import { Art } from './Art'
import { Avatar, avatars } from './Community'
import { repository } from './config'
import { errorText } from './i18n'
import { offlineReady } from './offline'
import { buy, daily, fresh, parseProgress, prices, type Item, type Progress } from './progress'
import { disablePush, enablePush, preparePush, pushEnabled, pushSupport, updatePush } from './push'
import { Calendar } from './Shell'
import { chime } from './study'
import { Dialog, Meter, useApp } from './ui'
import './settings.css'

export function Shop() {
  const { p, update, toast, t } = useApp()
  const products = [
    { id: 'refill', title: t.shop.refill, text: t.shop.refillText, icon: <Art name="heart" size={48}/>, disabled: p.hearts === 5 ? t.shop.full : '' },
    { id: 'freeze', title: t.shop.freeze, text: t.shop.freezeText(p.freezes), icon: <Snowflake size={48} color="var(--sky)" strokeWidth={2.5}/>, disabled: p.freezes === 2 ? t.shop.full : '' },
    { id: 'boost', title: t.shop.boost, text: t.shop.boostText, icon: <Art name="bolt" size={48}/>, disabled: p.boost > Date.now() ? t.shop.active(Math.ceil((p.boost - Date.now()) / 60000)) : '' },
  ] as const
  function purchase(id: Item) {
    if (buy(p, id) === p) return
    update(prev => buy(prev, id))
    if (p.settings.sound) chime('win')
    toast(t.shop.bought(prices[id]))
  }
  return <div className="stack">
    <div className="spread"><h1>{t.shop.title}</h1><b className="row gems"><Art name="gem"/>{p.gems}</b></div>
    <p className="sub">{t.shop.intro}</p>
    {products.map(({ id, title, text, icon, disabled }) => <article className="product panel" key={id}>
      {icon}<div><h3>{title}</h3><p className="sub">{text}</p></div>
      <button className="secondary" disabled={!!disabled || p.gems < prices[id]} onClick={() => purchase(id)}>
        {disabled || <><Art name="gem" size={22}/>{prices[id]}</>}
      </button>
    </article>)}
  </div>
}
export function Hearts() {
  const { open, go, p, t } = useApp()
  return <Dialog title={t.hearts.title} close={() => open(null)}>
    <div className="row heart-line">{[1, 2, 3, 4, 5].map(n => <Art key={n} name="heart" size={42} className={n > p.hearts ? 'empty' : ''}/>)}</div>
    <p>{t.hearts.text}</p>
    {p.hearts < 5 && <b>{t.hearts.next(Math.max(1, Math.ceil((p.recharge - Date.now()) / 60000)))}</b>}
    <button className="primary" onClick={() => go('ueben')}>{p.hearts === 5 ? t.hearts.practice : t.hearts.earn}</button>
    <button className="secondary" onClick={() => go('shop')}>{t.hearts.shop}</button>
  </Dialog>
}
export function Streak() {
  const { p, open, go, t } = useApp()
  const xp = daily(p).xp
  return <Dialog title={t.streak.title} close={() => open(null)}>
    <div className="row"><Art name="fire" size={65}/><div>
      <h2>{t.common.days(p.streak)}</h2><p className="sub">{t.streak.record(p.best, p.freezes)}</p>
    </div></div>
    <p>{t.streak.text}</p>
    <Calendar/>
    <div className="spread"><h3>{t.streak.goal}</h3><button className="link" onClick={() => open('setup')}>{t.streak.change}</button></div>
    <Meter value={xp} max={p.settings.goal} label={`${xp} / ${p.settings.goal} XP`}/>
    <button className="primary" onClick={() => go('lernen')}>{t.streak.keep}</button>
  </Dialog>
}
export function Setup() {
  const { p, update, open, toast, t } = useApp()
  const [goal, setGoal] = useState(p.settings.goal)
  return <Dialog title={t.goal.title} close={() => open(null)}>
    <img src="/read.webp" alt="" className="mini-pino"/>
    <p>{t.goal.text}</p>
    <div className="group">
      {[15, 30, 50, 100].map((n, i) => <button key={n} className="answer-option spread" aria-pressed={n === goal} onClick={() => setGoal(n)}>
        {t.goal.levels[i]}<b>{n} XP</b>
      </button>)}
    </div>
    <button className="primary" onClick={() => {
      update(prev => ({ ...prev, settings: { ...prev.settings, goal } }))
      toast(t.goal.saved)
      open(null)
    }}>{t.goal.save}</button>
  </Dialog>
}
export function More() {
  const { open, go, t } = useApp()
  return <Dialog title={t.more.title} close={() => open(null)}>
    <div>
      <button className="list-item" onClick={() => open('course')}><Map color="var(--mint)"/><div>{t.more.course}</div><ChevronRight/></button>
      <button className="list-item" onClick={() => go('ranglisten')}><Art name="cup" size={25}/><div>{t.more.leagues}</div><ChevronRight/></button>
      <button className="list-item" onClick={() => go('shop')}><Art name="shop" size={25}/><div>{t.nav.shop}</div><ChevronRight/></button>
      <button className="list-item" onClick={() => open('setup')}><Timer color="var(--sky)"/><div>{t.more.goal}</div><ChevronRight/></button>
      <button className="list-item" onClick={() => go('einstellungen')}><Settings2/><div>{t.nav.settings}</div><ChevronRight/></button>
      <button className="list-item" onClick={() => open('about')}><Info/><div>{t.nav.about}</div><ChevronRight/></button>
    </div>
  </Dialog>
}
export function About() {
  const { open, course, t } = useApp()
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    let active = true
    const check = () => offlineReady(course.id).then(ready => {
      if (!active) return
      setOffline(ready)
      if (!ready) timer = setTimeout(check, 2000)
    })
    let timer = setTimeout(check, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [course])
  return <Dialog title={t.about.title} close={() => open(null)}>
    <img src="/pino.webp" className="mini-pino" alt={t.about.alt}/>
    <p>{t.about.hello(course.to)}</p>
    <p>{t.about.free}</p>
    <h3>{t.about.phone}</h3>
    <p>{t.about.install}</p>
    <p role="status" className="sub">{offline ? t.about.ready : t.about.pending}</p>
    <div className="row">
      {import.meta.env.PROD && <a className="link" href="/licenses.txt" target="_blank" rel="noopener">{t.about.licenses}</a>}
      {repository && <a className="link" href={repository} target="_blank" rel="noopener">{t.about.source}</a>}
    </div>
    <button className="primary" onClick={() => open('course')}>{t.about.toCourse}</button>
  </Dialog>
}

function Reminders({ time }: { time: string }) {
  const { course, t, toast } = useApp()
  const support = pushSupport()
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    void pushEnabled().then(setOn)
    preparePush()
  }, [])
  if (support === 'install') return <small className="sub">{t.settings.pushIos}</small>
  if (support === 'no') return <small className="sub">{t.settings.pushOpen}</small>
  return <>
    <label className="spread">{t.settings.push}
      <input type="checkbox" role="switch" checked={on} disabled={busy || !time} onChange={async e => {
        const want = e.target.checked
        setBusy(true)
        try {
          if (want) await enablePush(time, course.from)
          else await disablePush()
          setOn(want)
          if (want) toast(t.settings.pushOn(time))
        } catch (error) {
          toast((error as Error).message === 'blocked' ? t.settings.pushBlocked
            : (error as Error).message === 'unsupported' ? t.settings.pushUnavailable : errorText(t, error))
        } finally { setBusy(false) }
      }}/>
    </label>
    {!on && <small className="sub">{t.settings.pushOpen}</small>}
  </>
}

function Account() {
  const { changePassword, deleteAccount, toast, go, t, p, course } = useApp()
  const [form, setForm] = useState<'password' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(task: () => Promise<void>, done: string) {
    setBusy(true)
    setError('')
    try {
      await task()
      setForm(null)
      toast(done)
    } catch (e) { setError(errorText(t, e)) }
    finally { setBusy(false) }
  }
  return <div className="panel group">
    <h2>{t.settings.account}</h2>
    <button className="secondary" onClick={() => { setForm('password'); setError('') }}><KeyRound size={20}/>{t.settings.password}</button>
    <button className="secondary danger" onClick={() => { setForm('delete'); setError('') }}><Trash2 size={20}/>{t.settings.delete}</button>
    {form === 'password' && <Dialog title={t.settings.password} close={() => setForm(null)}>
      <form className="group" onSubmit={e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        void run(() => changePassword(String(data.get('current')), String(data.get('password'))), t.settings.passwordSaved)
      }}>
        <label className="field">{t.settings.current}<input name="current" type="password" autoComplete="current-password" required minLength={8}/></label>
        <label className="field">{t.settings.newPassword}<input name="password" type="password" autoComplete="new-password" required minLength={8}/>
          <small className="sub">{t.auth.passwordRule}</small></label>
        {error && <p role="alert" className="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? t.common.wait : t.common.save}</button>
      </form>
    </Dialog>}
    {form === 'delete' && <Dialog title={t.settings.delete} close={() => setForm(null)}>
      <p>{t.settings.deleteText}</p>
      <form className="group" onSubmit={e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        void run(async () => {
          await deleteAccount(String(data.get('password')))
          // The server dropped the account's reminders; keep this device's reminder as a guest.
          void updatePush(p.settings.reminder, course.from).catch(() => {})
          go('profil')
        }, t.settings.deleted)
      }}>
        <label className="field">{t.settings.confirm}<input name="password" type="password" autoComplete="current-password" required minLength={8}/></label>
        {error && <p role="alert" className="alert">{error}</p>}
        <button className="primary danger" disabled={busy}><Trash2 size={20}/>{busy ? t.common.wait : t.settings.deleteNow}</button>
        <button type="button" className="secondary" onClick={() => setForm(null)}>{t.common.cancel}</button>
      </form>
    </Dialog>}
  </div>
}

export function Settings() {
  const { username, logout, p, update, open, go, toast, course, t } = useApp()
  // 'Gast' marks a profile without a name; it is shown as the username or "Guest".
  const [name, setName] = useState(p.name === 'Gast' ? username ?? '' : p.name)
  const [avatar, setAvatar] = useState(p.avatar)
  const [settings, setSettings] = useState(p.settings)
  const [incoming, setIncoming] = useState<Progress>()
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'parlino.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function load(file?: File) {
    if (!file) return
    try {
      const data = file.size < 900_000 && parseProgress(JSON.parse(await file.text()))
      if (!data) throw new Error()
      setIncoming(data)
    } catch { toast(t.settings.invalid) }
  }
  const toggles = [['sound', t.settings.sound], ['autoSpeak', t.settings.autoSpeak], ['mic', t.settings.mic]] as const
  return <div className="stack">
    <h1>{t.settings.title}</h1>
    <form className="stack" onSubmit={e => {
      e.preventDefault()
      update(p => ({ ...p, name: name.trim() || 'Gast', avatar, settings: { ...settings, goal: p.settings.goal } }))
      void updatePush(settings.reminder, course.from).catch(() => {})
      toast(t.settings.saved)
    }}>
      <div className="panel group">
        <label className="field">{t.settings.name}<input value={name} onChange={e => setName(e.target.value)} maxLength={30} placeholder={t.profile.guest}/></label>
        <h3>{t.settings.avatar}</h3>
        <div className="avatars">{avatars.map((a, i) =>
          <button type="button" key={a} onClick={() => setAvatar(a)} aria-label={t.settings.avatars[i]}
            aria-pressed={avatar === a}><Avatar avatar={a} size={38}/></button>)}</div>
      </div>
      <div className="panel group">
        <h2>{t.settings.theme}</h2>
        <div className="segmented" role="radiogroup" aria-label={t.settings.theme}>
          {(['system', 'light', 'dark'] as const).map(theme => <label key={theme}>
            <input type="radio" name="theme" value={theme} checked={settings.theme === theme} onChange={() => {
              setSettings({ ...settings, theme })
              update(p => ({ ...p, settings: { ...p.settings, theme } }))
            }}/>{t.settings.themes[theme]}
          </label>)}
        </div>
      </div>
      <div className="panel group">
        <div className="spread"><h2>{t.settings.learning}</h2><button className="link" type="button" onClick={() => open('setup')}>{t.settings.goal(p.settings.goal)}</button></div>
        {toggles.map(([k, label]) => <label key={k} className="spread">{label}
          <input type="checkbox" role="switch" checked={settings[k]} onChange={e => setSettings({ ...settings, [k]: e.target.checked })}/>
        </label>)}
        <small className="sub">{t.settings.speechNote}</small>
        <label className="field"><span className="row"><Bell size={19}/>{t.settings.reminder}</span>
          {/* Reminders after 23:00 couldn't be delivered on the same day. */}
          <input type="time" max="22:59" value={settings.reminder} onChange={e => setSettings({ ...settings, reminder: e.target.value })}/>
        </label>
        <small className="sub">{t.settings.reminderNote}</small>
        <Reminders time={p.settings.reminder}/>
      </div>
      <button className="primary">{t.common.save}</button>
    </form>
    {username && <Account/>}
    <div className="panel group">
      <h2>{t.settings.data}</h2>
      <button className="secondary" onClick={download}><Download size={20}/>{t.settings.backup}</button>
      <label className="secondary restore"><Upload size={20}/>{t.settings.restore}<input type="file" accept=".json,application/json" onChange={e => {
        void load(e.target.files?.[0]); e.target.value = ''
      }}/></label>
      {username && <button className="secondary" onClick={async () => {
        try { await logout(); go('profil') } catch (error) { toast(errorText(t, error)) }
      }}><LogOut size={20}/>{t.settings.logout}</button>}
      <button className="link alert" onClick={() => setIncoming({ ...fresh(), welcomed: true, course: course.id })}>{t.settings.reset}</button>
    </div>
    {incoming && <Dialog title={t.settings.replaceTitle} close={() => setIncoming(undefined)}>
      <p>{t.settings.replaceText(incoming.name === 'Gast' ? t.profile.guest : incoming.name, incoming.xp, !!username)}</p>
      <button className="primary" onClick={() => {
        update(() => incoming)
        void updatePush(incoming.settings.reminder, course.from).catch(() => {})
        go('profil')
        toast(t.settings.replaced)
      }}>{t.settings.replace}</button>
      <button className="secondary" onClick={() => setIncoming(undefined)}>{t.common.cancel}</button>
    </Dialog>}
  </div>
}
