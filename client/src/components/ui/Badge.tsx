import type { ReactNode } from 'react'

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  primary: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  danger: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
}

export function Badge({
  tone = 'neutral',
  solid = false,
  className = '',
  children,
}: {
  tone?: BadgeTone
  solid?: boolean
  className?: string
  children: ReactNode
}) {
  const solidClasses: Record<BadgeTone, string> = {
    neutral: 'bg-slate-700 text-white border-transparent',
    primary: 'bg-blue-600 text-white border-transparent',
    success: 'bg-emerald-600 text-white border-transparent',
    warning: 'bg-amber-500 text-white border-transparent',
    danger: 'bg-rose-600 text-white border-transparent',
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        solid ? solidClasses[tone] : TONE_CLASSES[tone]
      } ${className}`}
    >
      {children}
    </span>
  )
}

export function getStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'FOUND':
    case 'OPEN':
    case 'APPROVED':
    case 'RESOLVED':
    case 'COMPLETED':
      return 'success'
    case 'LOST':
    case 'REJECTED':
    case 'HIDDEN':
    case 'DELETED':
      return 'danger'
    case 'PENDING':
      return 'warning'
    case 'REVIEWED':
      return 'primary'
    default:
      return 'neutral'
  }
}
