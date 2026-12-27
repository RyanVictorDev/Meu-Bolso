import { useEffect, useRef, useState } from 'react'
import { formatBRLFromCents, splitBRL } from '../domain/finance'

/** Número principal: reais grandes, "R$" e centavos pequenos. Conta até o valor quando ele muda. */
export default function BigMoney({ amountCents }: { amountCents: number }) {
  const [shown, setShown] = useState(amountCents)
  const from = useRef(0)

  useEffect(() => {
    const start = from.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduced ? 0 : 650
    const startedAt = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(1, Math.max(0, (now - startedAt) / duration))
      const value = t === 1 ? amountCents : Math.round(start + (amountCents - start) * (1 - (1 - t) ** 4))
      from.current = value
      setShown(value)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [amountCents])

  const { negative, whole, cents } = splitBRL(shown)
  return (
    <div className="bigMoney sens">
      <span className="srOnly">{formatBRLFromCents(amountCents)}</span>
      <span aria-hidden="true">
        <small>{negative ? '−' : ''}R$</small>
        {whole}
        <small>,{cents}</small>
      </span>
    </div>
  )
}
