import { useMemo } from 'react'
import type { Transaction } from '../domain/finance'

/**
 * Saldo acumulado dia a dia, usado como cenário do topo.
 * O traço contínuo é o que já aconteceu; o pontilhado, os dias que faltam no mês.
 */
export default function BalanceCurve({
  transactions,
  days,
  throughDay,
}: {
  transactions: Transaction[]
  days: number
  throughDay: number
}) {
  const { line, area, dotX, dotY, zeroY } = useMemo(() => {
    const byDay = new Array<number>(days + 1).fill(0)
    for (const tx of transactions) {
      const day = Number(tx.occurredOn.slice(8, 10))
      if (day <= throughDay) byDay[day] += tx.type === 'RECEITA' ? tx.amountCents : -tx.amountCents
    }
    const values: number[] = []
    let running = 0
    for (let day = 1; day <= throughDay; day++) {
      running += byDay[day]
      values.push(running)
    }
    const min = Math.min(0, ...values)
    const max = Math.max(0, ...values)
    const span = max - min || 1
    const x = (index: number) => (days > 1 ? (index / (days - 1)) * 100 : 100)
    // Sem movimento a linha descansa na base, em vez de grudar no topo.
    const y = (value: number) => 80 - ((value - min) / span) * 72
    const points = values.map((value, index) => [x(index), y(value)] as const)
    let path = points.length ? `M${points[0][0]},${points[0][1]}` : 'M0,80'
    for (let i = 1; i < points.length; i++) {
      const middle = (points[i - 1][0] + points[i][0]) / 2
      path += ` C${middle},${points[i - 1][1]} ${middle},${points[i][1]} ${points[i][0]},${points[i][1]}`
    }
    const [lastX, lastY] = points[points.length - 1] ?? [0, 80]
    return { line: path, area: `${path} L100,${lastY} L100,100 L0,100 Z`, dotX: lastX, dotY: lastY, zeroY: min < 0 ? y(0) : null }
  }, [transactions, days, throughDay])

  return (
    <div className="balanceCurve sensShape" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="balance-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--mood)" stopOpacity="0.42" />
            <stop offset="1" stopColor="var(--mood)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {zeroY !== null ? <line x1="0" x2="100" y1={zeroY} y2={zeroY} className="balanceZero" /> : null}
        <path d={area} fill="url(#balance-area)" />
        <path d={line} className="balanceLine" />
        {throughDay < days ? <line x1={dotX} x2="100" y1={dotY} y2={dotY} className="balanceAhead" /> : null}
      </svg>
      <span className="balanceDot" style={{ left: `${dotX}%`, top: `${dotY}%` }} />
    </div>
  )
}
