import { useState } from 'react'
import { formatBRLFromCents, monthLabelFromYYYYMM, monthNameFromYYYYMM } from '../../domain/finance'

export type MonthTotals = { month: string; receitasCents: number; despesasCents: number }

/** Entradas e saídas mês a mês. Passe o mouse, toque ou use Tab para ler um mês. */
export default function MonthlyTrendChart({ months }: { months: MonthTotals[] }) {
  const [active, setActive] = useState(months.length - 1)
  const max = Math.max(1, ...months.flatMap((m) => [m.receitasCents, m.despesasCents]))
  const current = months[Math.min(active, months.length - 1)]

  return (
    <div>
      <dl className="trendRead" aria-live="polite">
        <div>
          <dt>{monthLabelFromYYYYMM(current.month)}</dt>
          <dd className="sens">{formatBRLFromCents(current.receitasCents - current.despesasCents)}</dd>
        </div>
        <div>
          <dt>
            <i className="keyIn" /> Entrou
          </dt>
          <dd className="sens">{formatBRLFromCents(current.receitasCents)}</dd>
        </div>
        <div>
          <dt>
            <i className="keyOut" /> Saiu
          </dt>
          <dd className="sens">{formatBRLFromCents(current.despesasCents)}</dd>
        </div>
      </dl>
      <div className="trend">
        {months.map((m, index) => (
          <button
            type="button"
            key={m.month}
            className={`trendMonth${index === active ? ' trendMonthActive' : ''}`}
            onMouseEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            onClick={() => setActive(index)}
            aria-label={`${monthLabelFromYYYYMM(m.month)}: entrou ${formatBRLFromCents(m.receitasCents)}, saiu ${formatBRLFromCents(m.despesasCents)}`}
          >
            <span className="trendBars">
              <i className="keyIn" style={{ height: `${(m.receitasCents / max) * 100}%` }} />
              <i className="keyOut" style={{ height: `${(m.despesasCents / max) * 100}%` }} />
            </span>
            <span>{monthNameFromYYYYMM(m.month).slice(0, 3)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
