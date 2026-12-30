import s from './Progress.module.css'

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <div className={s.bar} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div className={s.fill} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** A ring that fills up, used for the daily goal. */
export function Ring({ value, size = 64, children, label }: { value: number; size?: number; children?: React.ReactNode; label: string }) {
  const r = 26
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className={s.ring} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        <circle cx="32" cy="32" r={r} className={s.track} />
        <circle cx="32" cy="32" r={r} className={s.arc} strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform="rotate(-90 32 32)" />
      </svg>
      <div className={s.center}>{children}</div>
    </div>
  )
}
