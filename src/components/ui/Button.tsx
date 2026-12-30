import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { Icon, type IconName } from './Icon'
import s from './Button.module.css'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface Common {
  variant?: Variant
  icon?: IconName
  block?: boolean
  children?: ReactNode
}

const cls = (variant: Variant, block?: boolean, extra?: string) => [s.button, s[variant], block ? s.block : '', extra ?? ''].join(' ')

export function Button({
  variant = 'primary',
  icon,
  block,
  children,
  className,
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cls(variant, block, className)} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'primary', icon, block, children, className, ...rest }: Common & LinkProps) {
  return (
    <Link className={cls(variant, block, className)} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </Link>
  )
}

export function IconButton({ icon, label, ...rest }: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={s.iconButton} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  )
}

export function IconLink({ icon, label, ...rest }: { icon: IconName; label: string } & LinkProps) {
  return (
    <Link className={s.iconButton} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </Link>
  )
}
