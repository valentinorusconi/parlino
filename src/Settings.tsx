import { useEffect, useState } from 'react'
import { Bell, ChevronRight, Download, Info, LogOut, Map, Settings2, Snowflake, Timer, Upload } from 'lucide-react'
import { Art } from './Art'
import { Avatar, avatars } from './Community'
import { Calendar } from './Shell'
import { buy, daily, fresh, parseProgress, prices, type Item, type Progress } from './progress'
import { chime } from './study'
import { Meter, Modal, useApp } from './ui'
import './settings.css'

export function Shop() {
  const { p, update, toast } = useApp()
  const products = [
    { id: 'refill', title: 'Herzen auffüllen', text: 'Fülle deine fünf Herzen sofort wieder auf.', icon: <Art name="heart" size={48}/>, disabled: p.hearts === 5 ? 'Voll' : '' },
    { id: 'freeze', title: 'Streak auf Eis', text: `Schützt deine Serie automatisch für einen verpassten Tag. Vorrat: ${p.freezes} von 2.`, icon: <Snowflake size={48} color="var(--sky)" strokeWidth={2.5}/>, disabled: p.freezes === 2 ? 'Voll' : '' },
    { id: 'boost', title: 'Doppelte XP', text: 'Sammle 15 Minuten lang doppelt so viele XP pro Runde.', icon: <Art name="bolt" size={48}/>, disabled: p.boost > Date.now() ? `Aktiv · ${Math.ceil((p.boost - Date.now()) / 60000)} Min.` : '' },
  ] as const
  function purchase(id: Item) {
    if (buy(p, id) === p) return
    update(prev => buy(prev, id))
    if (p.settings.sound) chime('win')
    toast(`Gekauft! −${prices[id]} Edelsteine`)
  }
  return <div className="stack">
    <div className="spread"><h1>Shop</h1><b className="row gems"><Art name="gem"/>{p.gems}</b></div>
    <p className="sub">Verdiene Edelsteine mit Lektionen, Missionen und Schatztruhen.</p>
    {products.map(({ id, title, text, icon, disabled }) => <article className="product panel" key={id}>
      {icon}<div><h3>{title}</h3><p className="sub">{text}</p></div>
      <button className="secondary" disabled={!!disabled || p.gems < prices[id]} onClick={() => purchase(id)}>
        {disabled || <><Art name="gem" size={22}/>{prices[id]}</>}
      </button>
    </article>)}
  </div>
}
export function Hearts() {
  const { open, go, p } = useApp()
  return <Modal title="Deine Herzen" close={() => open(null)}>
    <div className="row heart-line">{[1,2,3,4,5].map(n => <Art key={n} name="heart" size={42} className={n > p.hearts ? 'empty' : ''}/>)}</div>
    <p>Bei einem Fehler auf dem Lernpfad verlierst du ein Herz. Alle 30 Minuten bekommst du eines zurück. Beim Üben verlierst du keine Herzen.</p>
    {p.hearts < 5 && <b>Nächstes Herz in {Math.max(1,Math.ceil((p.recharge - Date.now()) / 60000))} Minuten</b>}
    <button className="primary" onClick={() => go('ueben')}>{p.hearts === 5 ? 'Üben' : 'Für ein Herz üben'}</button>
    <button className="secondary" onClick={() => go('shop')}>Zum Shop</button>
  </Modal>
}
export function Streak() {
  const { p, open, go } = useApp()
  const xp = daily(p).xp
  return <Modal title="Dein Streak" close={() => open(null)}>
    <div className="row"><Art name="fire" size={65}/><div>
      <h2>{p.streak} {p.streak === 1 ? 'Tag' : 'Tage'}</h2><p className="sub">Rekord: {p.best} · Streak auf Eis: {p.freezes}</p>
    </div></div>
    <p>Lerne jeden Tag mindestens eine Lektion, um deinen Streak zu verlängern.</p>
    <Calendar/>
    <div className="spread"><h3>Tagesziel</h3><button className="link" onClick={() => open('setup')}>Ändern</button></div>
    <Meter value={xp} max={p.settings.goal} label={`${xp} / ${p.settings.goal} XP`}/>
    <button className="primary" onClick={() => go('lernen')}>Weiterlernen</button>
  </Modal>
}
export function Setup() {
  const { p, update, open, toast } = useApp()
  const [goal, setGoal] = useState(p.settings.goal)
  return <Modal title="Wie viel möchtest du üben?" close={() => open(null)}>
    <img src="/read.webp" alt="" className="mini-pino"/>
    <p>Lege dein tägliches Lernziel fest. Mit einer neuen Lektion erhältst du mindestens 15 XP.</p>
    <div className="group">
      {[15,30,50,100].map((n, i) => <button key={n} className="answer-option spread" aria-pressed={n === goal} onClick={() => setGoal(n)}>
        {['Entspannt', 'Regelmäßig', 'Ehrgeizig', 'Intensiv'][i]}<b>{n} XP</b>
      </button>)}
    </div>
    <button className="primary" onClick={() => {
      update(prev => ({ ...prev, settings: { ...prev.settings, goal } }))
      toast('Tagesziel gespeichert')
      open(null)
    }}>Ziel speichern</button>
  </Modal>
}
export function More() {
  const { open, go } = useApp()
  return <Modal title="Mehr" close={() => open(null)}>
    <div>
      <button className="list-item" onClick={() => open('course')}><Map color="var(--mint)"/><div>Kurs und Einstufungstest</div><ChevronRight/></button>
      <button className="list-item" onClick={() => go('ranglisten')}><Art name="cup" size={25}/><div>Ranglisten & Freunde</div><ChevronRight/></button>
      <button className="list-item" onClick={() => go('shop')}><Art name="shop" size={25}/><div>Shop</div><ChevronRight/></button>
      <button className="list-item" onClick={() => open('setup')}><Timer color="var(--sky)"/><div>Tagesziel</div><ChevronRight/></button>
      <button className="list-item" onClick={() => go('einstellungen')}><Settings2/><div>Einstellungen</div><ChevronRight/></button>
      <button className="list-item" onClick={() => open('about')}><Info/><div>Über Parlino</div><ChevronRight/></button>
    </div>
  </Modal>
}
export function About() {
  const { open } = useApp()
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    let active = true
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then(() => { if (active) setOffline(true) })
    }
    return () => { active = false }
  }, [])
  return <Modal title="Über Parlino" close={() => open(null)}>
    <img src="/pino.webp" className="mini-pino" alt="Pino, der Fuchs"/>
    <p>Ciao! Ich bin Pino. Mit mir lernst du Schritt für Schritt Italienisch. Tippe auf den orangefarbenen Stern, um zu starten.</p>
    <p>Parlino ist ein freies Open-Source-Projekt. Als Gast lernst du auf diesem Gerät. Mit einem Konto kannst du deinen Fortschritt synchronisieren.</p>
    <h3>Auf dem Handy</h3>
    <p>Öffne das Browsermenü und wähle „App installieren“ oder im Teilen-Menü „Zum Home-Bildschirm“.</p>
    <p role="status" className="sub">{offline ? 'Offline bereit: Kurs und Audio sind auf diesem Gerät gespeichert.' : 'Für die Offline-Nutzung muss dein Browser den Kurs und die Audiodateien zuerst speichern.'}</p>
    {import.meta.env.PROD && <a className="link" href="/licenses.txt" target="_blank" rel="noopener">Lizenzen</a>}
    <button className="primary" onClick={() => open('course')}>Zum Kurs</button>
  </Modal>
}
export function Settings() {
  const { username, logout, p, update, open, go, toast } = useApp()
  const [name, setName] = useState(p.name)
  const [avatar, setAvatar] = useState(p.avatar)
  const [settings, setSettings] = useState(p.settings)
  const [incoming, setIncoming] = useState<Progress>()
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'parlino-de-it.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function load(file?: File) {
    if (!file) return
    try {
      const data = file.size < 900_000 && parseProgress(JSON.parse(await file.text()))
      if (!data) throw new Error()
      setIncoming(data)
    } catch { toast('Diese Datei ist keine gültige Sicherung von Parlino.') }
  }
  const toggles = [
    ['sound', 'Soundeffekte'], ['autoSpeak','Sätze automatisch vorlesen'], ['mic', 'Sprechübungen mit Mikrofon'],
  ] as const
  return <div className="stack">
    <h1>Einstellungen</h1>
    <form className="stack" onSubmit={e => {
      e.preventDefault()
      update(p => ({ ...p, name: name.trim(), avatar, settings: { ...settings, goal: p.settings.goal } }))
      toast('Einstellungen gespeichert')
    }}>
      <div className="panel group">
        <label className="field">Anzeigename<input value={name} onChange={e => setName(e.target.value)} maxLength={30} required/></label>
        <h3>Profilbild</h3>
        <div className="avatars">{avatars.map((a,i) =>
          <button type="button" key={a} onClick={() => setAvatar(a)} aria-label={['Pino','Person','Eis','Pokal','Blitz','Herz','Buch','Edelstein'][i]}
            aria-pressed={avatar === a}><Avatar avatar={a} size={38}/></button>)}</div>
      </div>
      <div className="panel group">
        <div className="spread"><h2>Lernen</h2><button className="link" type="button" onClick={() => open('setup')}>Ziel: {p.settings.goal} XP</button></div>
        {toggles.map(([k,label]) => <label key={k} className="spread">{label}
          <input type="checkbox" role="switch" checked={settings[k]} onChange={e => setSettings({ ...settings, [k]: e.target.checked })}/>
        </label>)}
        <small className="sub">Italienische Hörbeispiele sind im Kurs enthalten. Beim Sprechen kann dein Browser Audio an seinen Spracherkennungsdienst senden.</small>
        <label className="field"><span className="row"><Bell size={19}/>Lernerinnerung</span>
          <input type="time" value={settings.reminder} onChange={e => setSettings({ ...settings, reminder: e.target.value })}/>
        </label>
        <small className="sub">Erinnert dich, solange Parlino geöffnet ist. Leer lassen zum Ausschalten.</small>
      </div>
      <button className="primary" disabled={!name.trim()}>Speichern</button>
    </form>
    <div className="panel group">
      <h2>Deine Daten</h2>
      <button className="secondary" onClick={download}><Download size={20}/>Sicherung speichern</button>
      <label className="secondary restore"><Upload size={20}/>Sicherung laden<input type="file" accept=".json,application/json" onChange={e => {
        void load(e.target.files?.[0]); e.target.value = ''
      }}/></label>
      {username && <button className="secondary" onClick={async () => {
        try { await logout(); go('profil') } catch (error) { toast((error as Error).message) }
      }}><LogOut size={20}/>Abmelden</button>}
      <button className="link alert" onClick={() => setIncoming(fresh())}>Fortschritt zurücksetzen</button>
    </div>
    {incoming && <Modal title="Fortschritt ersetzen?" close={() => setIncoming(undefined)}>
      <p>Dein aktueller Stand wird durch das Profil „{incoming.name}“ mit {incoming.xp} XP ersetzt{username && ', auch in deinem Konto'}.</p>
      <button className="primary" onClick={() => { update(() => incoming); go('profil'); toast('Fortschritt aktualisiert') }}>Ja, ersetzen</button>
      <button className="secondary" onClick={() => setIncoming(undefined)}>Abbrechen</button>
    </Modal>}
  </div>
}
