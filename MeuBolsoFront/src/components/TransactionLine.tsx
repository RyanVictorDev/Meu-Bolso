import type { ReactNode } from 'react'
import type { Category, Transaction } from '../domain/finance'
import { formatBRLFromCents } from '../domain/finance'
import CategoryIcon from './icons/CategoryIcon'

export default function TransactionLine({
  tx,
  category,
  hint,
  onOpen,
  actions,
}: {
  tx: Transaction
  category?: Category
  hint?: string
  onOpen?: () => void
  actions?: ReactNode
}) {
  const categoryName = category?.name ?? 'Categoria'
  const title = tx.description || categoryName
  const sub = [tx.description ? categoryName : null, hint].filter(Boolean).join(' · ')
  const content = (
    <>
      <span className="lineIcon">
        <CategoryIcon name={categoryName} emoji={category?.emoji} />
      </span>
      <span className="lineText">
        <span className="lineTitle">{title}</span>
        {sub ? <span className="lineSub">{sub}</span> : null}
      </span>
      <span className={`lineAmount sens ${tx.type === 'RECEITA' ? 'lineAmountIn' : ''}`}>
        {tx.type === 'RECEITA' ? '+' : '−'}
        {formatBRLFromCents(tx.amountCents)}
      </span>
    </>
  )
  return (
    <li className="line">
      {onOpen ? (
        <button type="button" className="lineMain" onClick={onOpen}>
          {content}
        </button>
      ) : (
        <div className="lineMain">{content}</div>
      )}
      {actions ? <div className="lineActions">{actions}</div> : null}
    </li>
  )
}
