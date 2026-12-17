import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { Volume2, X } from 'lucide-react'
import type { Learner } from './account'
import type { Lesson, Unit } from './course/types'
import type { Session } from './study'
import { speak } from './audio'

export const pages = ['lernen', 'ueben', 'ranglisten', 'missionen', 'shop', 'profil', 'einstellungen'] as const
export type Page = typeof pages[number]
export type Overlay = 'course' | 'streak' | 'hearts' | 'more' | 'auth' | 'setup' | 'about'
  | { guide: Unit } | { lesson: Lesson } | { chest: Unit }
export interface AppState extends Learner {
  go: (page: Page) => void
  open: (overlay: Overlay | null) => void
  start: (session: Session) => void
  jump: (index: number) => void
  toast: (message: string) => void
}
export const AppContext = createContext<AppState | null>(null)
export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('AppContext fehlt')
  return value
}

export function Modal({ title, children, close, wide = false }: {
  title: string; children: ReactNode; close: () => void; wide?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} className={wide ? 'modal wide' : 'modal'} aria-label={title}
    onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === dialog.current) close() }}>
    <div className="modal-body">
      <header><h2>{title}</h2><button className="icon-btn" aria-label="Schließen" onClick={close}><X/></button></header>
      {children}
    </div>
  </dialog>
}

export function Voice({ text }: { text: string }) {
  return <button className="icon-btn voice" aria-label={`Anhören: ${text}`} onClick={() => speak(text)}>
    <Volume2 strokeWidth={2.6}/>
  </button>
}

export function Meter({ value, max, label }: { value: number; max: number; label?: string }) {
  return <div className="meter" role="progressbar" aria-label={label ?? 'Fortschritt'}
    aria-valuenow={Math.min(value, max)} aria-valuemax={max}>
    <div style={{ width: `${Math.min(value * 100 / max, 100)}%` }}/>
    {label && <span>{label}</span>}
  </div>
}
