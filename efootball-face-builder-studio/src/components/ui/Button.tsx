import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Icon, type IconName } from './Icon'
import { Spinner } from './Spinner'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-volt-500 text-white shadow-glow active:bg-volt-600 disabled:bg-ink-600 disabled:text-mute-500 disabled:shadow-none',
  secondary: 'bg-ink-700 text-white border border-ink-500 active:bg-ink-600 disabled:text-mute-500',
  ghost: 'text-mute-300 active:bg-ink-700 disabled:text-mute-500',
  danger: 'bg-red-600/15 text-red-300 border border-red-500/40 active:bg-red-600/30 disabled:opacity-50',
}

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 text-base font-semibold transition-colors select-none disabled:cursor-not-allowed'

interface CommonProps {
  variant?: Variant
  icon?: IconName
  block?: boolean
  children: ReactNode
  className?: string
}

export function Button({
  variant = 'primary',
  icon,
  block,
  loading,
  children,
  className,
  disabled,
  ...rest
}: CommonProps & { loading?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(BASE, VARIANTS[variant], block && 'w-full', className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Spinner size={18} /> : icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  )
}

export function LinkButton({
  variant = 'primary',
  icon,
  block,
  children,
  className,
  ...rest
}: CommonProps & LinkProps) {
  return (
    <Link className={cn(BASE, VARIANTS[variant], block && 'w-full', className)} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </Link>
  )
}
