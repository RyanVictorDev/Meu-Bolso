import type { ReactNode } from 'react'

export default function CategoryIcon({ name, emoji }: { name: string; emoji?: string | null }): ReactNode {
  const trimmed = emoji?.trim()
  if (trimmed) {
    return (
      <span className="categoryIconEmoji" aria-hidden>
        {trimmed}
      </span>
    )
  }

  const key = name.trim().toLowerCase()

  if (key.includes('moradia')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3 11L12 4L21 11V20H3V11Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M9 20V12H15V20" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    )
  }

  if (key.includes('aliment')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 3v5a3 3 0 0 0 6 0V3M8 3v18" />
        <path d="M18 21V3c-2.5 1.2-4 4-4 7.5V14h4" />
      </svg>
    )
  }

  if (key.includes('transporte')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 16v-3.5l2-5.2A2 2 0 0 1 7.9 6h8.200a2 2 0 0 1 1.9 1.300l2 5.200V16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" />
        <path d="M4.5 12h15M6.5 17v2M17.5 17v2M8 14.500h.01M16 14.500h.01" />
      </svg>
    )
  }

  if (key.includes('saúde') || key.includes('saude')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 21s-7-4.6-9.2-9C1.1 8.6 3 6 5.9 6c1.7 0 2.8 1 3.6 2c.8-1 1.9-2 3.6-2C16 6 17.9 8.6 21.2 12c-2.2 4.4-9.2 9-9.2 9Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M12 9V13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M10 11H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  if (key.includes('lazer')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 8a1.5 1.5 0 0 1 1.5-1.500h13A1.5 1.5 0 0 1 20 8v2a2 2 0 0 0 0 4v2a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 16v-2a2 2 0 0 0 0-4Z" />
        <path d="M14 7v2M14 11v2M14 15v2" />
      </svg>
    )
  }

  if (key.includes('educ')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 7L12 3L21 7L12 11L3 7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M3 7V17L12 21L21 17V7" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" opacity="0.9" />
      </svg>
    )
  }

  if (key.includes('cont')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M7 3H17L21 7V21H7V3Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M7 7H21" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" opacity="0.85" />
        <path d="M10 11H18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M10 15H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  if (key.includes('salár') || key.includes('salario')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    )
  }

  if (key.includes('freelance')) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="5" width="16" height="11" rx="2" />
        <path d="M2 19.500h20" />
      </svg>
    )
  }

  // "Outros" and fallback
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2L14 8L20 10L14 12L12 18L10 12L4 10L10 8L12 2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

