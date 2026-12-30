import type { ReactNode } from 'react'
import s from './Screen.module.css'

/** Page frame: a sticky header with optional start/end actions, and a centred content column. */
export function Screen({
  title,
  start,
  end,
  children,
  fill,
}: {
  title?: ReactNode
  start?: ReactNode
  end?: ReactNode
  children: ReactNode
  /** Content takes the full remaining height (maps, sessions). */
  fill?: boolean
}) {
  return (
    <div className={fill ? `${s.screen} ${s.screenFill}` : s.screen}>
      <header className={s.header}>
        <div className={s.side}>{start}</div>
        <h1 className={s.title}>{title}</h1>
        <div className={`${s.side} ${s.end}`}>{end}</div>
      </header>
      <main className={fill ? `${s.main} ${s.fill}` : s.main}>{children}</main>
    </div>
  )
}

export function Section({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <section className={s.section}>
      {title && <h2 className={s.sectionTitle}>{title}</h2>}
      {children}
    </section>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`${s.card} ${className ?? ''}`}>{children}</div>
}
