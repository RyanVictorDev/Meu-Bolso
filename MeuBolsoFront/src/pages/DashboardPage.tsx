import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  currentYearMonth,
  daysInMonth,
  formatBRLFromCents,
  friendlyDay,
  monthLabelFromYYYYMM,
  monthNameFromYYYYMM,
  shiftMonth,
} from '../domain/finance'
import type { Transaction } from '../domain/finance'
import { useEnvironment } from '../services/useEnvironment'
import { useFinance } from '../services/useFinance'
import { useLiquidGlass } from '../lib/liquidGlass'
import { useHiddenValues } from '../lib/privacy'
import BalanceCurve from '../components/BalanceCurve'
import BigMoney from '../components/BigMoney'
import BudgetModal from '../components/BudgetModal'
import CategoryIcon from '../components/icons/CategoryIcon'
import DashboardSkeleton from '../components/DashboardSkeleton'
import TransactionLine from '../components/TransactionLine'
import Select from '../components/ui/Select'
import Snackbar from '../components/ui/Snackbar'
import { getStoredLocale } from '../i18n/localeStorage'
import { localizeThrownErrorMessage } from '../i18n/messages'

const GLASS = { radius: 26, bezel: 22, depth: 34, dispersion: 5, blur: 5 }

type MonthView = { month: string; transactions: Transaction[]; previousExpensesCents: number }

function sumOf(transactions: Transaction[], type: Transaction['type']) {
  return transactions.reduce((acc, tx) => (tx.type === type ? acc + tx.amountCents : acc), 0)
}

export default function DashboardPage() {
  const { loading, data, getTransactionSummary, listTransactions } = useFinance()
  const { canEdit } = useEnvironment()
  const { hidden, toggle } = useHiddenValues()
  const [view, setView] = useState<MonthView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [selectedMonth, setSelectedMonth] = useState('')
  const [budgetOpen, setBudgetOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const glassRef = useRef<HTMLDivElement>(null)

  const thisMonth = currentYearMonth()
  const month = selectedMonth || thisMonth
  const isCurrent = month === thisMonth
  const days = daysInMonth(month)
  const throughDay = isCurrent ? new Date().getDate() : days

  const monthOptions = useMemo(() => {
    const set = new Set(Array.from({ length: 12 }, (_, i) => shiftMonth(thisMonth, -i)))
    data?.budgets.forEach((budget) => set.add(budget.month))
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }, [data, thisMonth])

  useEffect(() => {
    if (loading || !data) return
    let active = true
    const load = async () => {
      try {
        const previous = shiftMonth(month, -1)
        // Mês em andamento se compara com os mesmos dias do anterior, não com o mês inteiro.
        const previousEnd = String(isCurrent ? Math.min(throughDay, daysInMonth(previous)) : daysInMonth(previous)).padStart(
          2,
          '0',
        )
        const [summary, first] = await Promise.all([
          getTransactionSummary({ dateFrom: `${previous}-01`, dateTo: `${previous}-${previousEnd}` }),
          listTransactions({ month, page: 0, size: 100 }),
        ])
        const transactions = [...first.content]
        for (let page = 1; page < first.totalPages && active; page++) {
          transactions.push(...(await listTransactions({ month, page, size: 100 })).content)
        }
        if (!active) return
        setView({ month, transactions, previousExpensesCents: summary.despesasCents })
        setError(null)
      } catch (e) {
        if (active)
          setError(
            e instanceof Error ? localizeThrownErrorMessage(e.message, getStoredLocale()) : 'Não foi possível carregar o mês.',
          )
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [month, isCurrent, throughDay, data, getTransactionSummary, listTransactions, loading, attempt])

  const ready = Boolean(!loading && data && view)
  useLiquidGlass(glassRef, GLASS, ready)

  const expenseRows = useMemo(() => {
    if (!data || !view) return []
    const spent = new Map<string, number>()
    for (const tx of view.transactions) {
      if (tx.type === 'DESPESA') spent.set(tx.categoryId, (spent.get(tx.categoryId) ?? 0) + tx.amountCents)
    }
    const limits = new Map(data.budgets.filter((b) => b.month === view.month).map((b) => [b.categoryId, b.limitCents]))
    return data.categories
      .filter((c) => c.type === 'DESPESA')
      .map((category) => ({ category, spent: spent.get(category.id) ?? 0, limit: limits.get(category.id) ?? 0 }))
      .filter((row) => row.spent > 0 || row.limit > 0)
      .sort((a, b) => b.spent - a.spent)
  }, [data, view])

  if (error && !view) {
    return (
      <div className="emptyState" role="alert">
        {error}{' '}
        <button type="button" className="smallBtn" onClick={() => setAttempt((n) => n + 1)}>
          Tentar novamente
        </button>
      </div>
    )
  }
  if (loading || !data || !view) return <DashboardSkeleton />

  const income = sumOf(view.transactions, 'RECEITA')
  const expenses = sumOf(view.transactions, 'DESPESA')
  const balance = income - expenses
  const budgetTotal = expenseRows.reduce((acc, row) => acc + row.limit, 0)
  const budgetSpent = expenseRows.reduce((acc, row) => (row.limit > 0 ? acc + row.spent : acc), 0)
  const hasBudget = budgetTotal > 0
  const used = hasBudget ? budgetSpent / budgetTotal : income > 0 ? expenses / income : expenses > 0 ? 1 : 0
  const mood = balance < 0 ? 'bad' : hasBudget && budgetSpent > budgetTotal ? 'tight' : 'good'

  const difference = expenses - view.previousExpensesCents
  const previousName = monthNameFromYYYYMM(shiftMonth(month, -1))
  const comparison =
    view.transactions.length === 0
      ? 'Nenhuma transação neste mês ainda.'
      : view.previousExpensesCents === 0
        ? null
        : difference === 0
          ? `Mesmo gasto ${isCurrent ? 'do mesmo período' : ''} de ${previousName}.`
          : {
              amount: formatBRLFromCents(Math.abs(difference)),
              text: `a ${difference > 0 ? 'mais' : 'menos'} em gastos que ${isCurrent ? 'no mesmo período de' : 'em'} ${previousName}`,
            }

  const daysLeft = days - throughDay + 1
  const freePerDay = Math.max(0, Math.floor((hasBudget ? budgetTotal - budgetSpent : balance) / daysLeft))
  const activeGoals = data.goals
    .filter((goal) => !goal.archived)
    .sort((a, b) => b.currentCents / b.targetCents - a.currentCents / a.targetCents)

  return (
    <>
      <section className="hero" data-mood={mood} aria-label={`Resumo de ${monthLabelFromYYYYMM(month)}`}>
        <div className="heroInner">
          <div className="heroControls">
            <Select
              className="monthSelectControl heroMonth"
              value={month}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Mês"
            >
              {monthOptions.map((option) => (
                <option value={option} key={option}>
                  {monthLabelFromYYYYMM(option)}
                </option>
              ))}
            </Select>
            <button
              type="button"
              className="roundBtn"
              onClick={toggle}
              aria-pressed={hidden}
              aria-label={hidden ? 'Mostrar valores' : 'Esconder valores'}
              title={hidden ? 'Mostrar valores' : 'Esconder valores'}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="2.8" />
                {hidden ? <path d="M4 4l16 16" /> : null}
              </svg>
            </button>
          </div>

          <h1 className="heroLabel">Saldo de {monthNameFromYYYYMM(month)}</h1>
          <BigMoney amountCents={balance} />
          <p className="heroNote">
            {comparison === null || typeof comparison === 'string' ? (
              comparison
            ) : (
              <>
                <strong className="sens">{comparison.amount}</strong> {comparison.text}
              </>
            )}
          </p>

          <div className="heroStage">
            <BalanceCurve transactions={view.transactions} days={days} throughDay={throughDay} />
            <div className="heroCard liquid" ref={glassRef}>
              <div className="track">
                <div className="trackEnds">
                  <strong className="sens">{formatBRLFromCents(hasBudget ? budgetSpent : expenses)}</strong>
                  <strong className="sens">{formatBRLFromCents(hasBudget ? budgetTotal : income)}</strong>
                </div>
                <div
                  className="trackLine"
                  role="img"
                  aria-label={`${Math.round(used * 100)}% ${hasBudget ? 'do orçamento usado' : 'das entradas gastas'}`}
                >
                  <span className="trackFill" style={{ width: `${Math.min(100, used * 100)}%` }} />
                  <span className="trackDot" style={{ left: `${Math.min(100, used * 100)}%` }} />
                </div>
                <div className="trackEnds trackCaption">
                  <span>{hasBudget ? 'Gasto do orçamento' : 'Gasto'}</span>
                  <span>{hasBudget ? 'Limite do mês' : 'Entrou'}</span>
                </div>
              </div>
              <dl className="heroStats">
                <div>
                  <dt>Entrou</dt>
                  <dd className="sens">{formatBRLFromCents(income)}</dd>
                </div>
                <div>
                  <dt>Saiu</dt>
                  <dd className="sens">{formatBRLFromCents(expenses)}</dd>
                </div>
                <div>
                  <dt>{isCurrent ? 'Livre por dia' : 'Gasto por dia'}</dt>
                  <dd className="sens">{formatBRLFromCents(isCurrent ? freePerDay : Math.round(expenses / days))}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="emptyState" role="alert">
          {error}
        </div>
      ) : null}

      <div className="dashGrid">
        <section className="card">
          <div className="sectionHead">
            <h2 className="sectionTitle">Orçamento por categoria</h2>
            {canEdit ? (
              <button type="button" className="textBtn" onClick={() => setBudgetOpen(true)}>
                {hasBudget ? 'Ajustar limites' : 'Definir limites'}
              </button>
            ) : null}
          </div>
          {expenseRows.length === 0 ? (
            <p className="quietEmpty">{canEdit ? 'Defina um limite por categoria e acompanhe aqui quanto ainda dá para gastar.' : 'Nenhum gasto ou limite neste mês.'}</p>
          ) : (
            <ul className="lines">
              {expenseRows.map(({ category, spent, limit }) => {
                const over = limit > 0 && spent > limit
                return (
                  <li className="budgetLine" key={category.id}>
                    <span className="lineIcon">
                      <CategoryIcon name={category.name} emoji={category.emoji} />
                    </span>
                    <span className="lineText">
                      <span className="lineTitle">{category.name}</span>
                      <span className={`lineSub sens ${over ? 'lineOver' : ''}`}>
                        {limit === 0
                          ? 'Sem limite'
                          : over
                            ? `Passou ${formatBRLFromCents(spent - limit)} do limite`
                            : `Restam ${formatBRLFromCents(limit - spent)}`}
                      </span>
                    </span>
                    <span className="lineAmount sens">
                      {formatBRLFromCents(spent)}
                      {limit > 0 ? <small> de {formatBRLFromCents(limit)}</small> : null}
                    </span>
                    {limit > 0 ? (
                      <span className="meter" aria-hidden="true">
                        <span className={over ? 'meterOver' : ''} style={{ width: `${Math.min(100, (spent / limit) * 100)}%` }} />
                      </span>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <div className="dashSide">
          <section className="card">
            <div className="sectionHead">
              <h2 className="sectionTitle">Últimas transações</h2>
              <Link className="textBtn" to="/transacoes">
                Ver todas
              </Link>
            </div>
            {view.transactions.length === 0 ? (
              <p className="quietEmpty">
                Nada por aqui ainda. {canEdit ? <Link to="/transacoes?nova=1">Lançar a primeira transação</Link> : null}
              </p>
            ) : (
              <ul className="lines">
                {view.transactions.slice(0, 5).map((tx) => (
                  <TransactionLine
                    key={tx.id}
                    tx={tx}
                    category={data.categories.find((c) => c.id === tx.categoryId)}
                    hint={friendlyDay(tx.occurredOn)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="sectionHead">
              <h2 className="sectionTitle">Metas</h2>
              <Link className="textBtn" to="/objetivos">
                {activeGoals.length ? 'Ver metas' : 'Criar meta'}
              </Link>
            </div>
            {activeGoals.length === 0 ? (
              <p className="quietEmpty">Guarde para algo com nome e prazo.</p>
            ) : (
              <ul className="lines">
                {activeGoals.slice(0, 3).map((goal) => {
                  const progress = Math.min(100, Math.floor((goal.currentCents / goal.targetCents) * 100))
                  return (
                    <li className="budgetLine goalLine" key={goal.id}>
                      <span className="lineText">
                        <span className="lineTitle">{goal.name}</span>
                        <span className="lineSub sens">
                          {formatBRLFromCents(goal.currentCents)} de {formatBRLFromCents(goal.targetCents)}
                        </span>
                      </span>
                      <span className="lineAmount">{progress}%</span>
                      <span className="meter" aria-hidden="true">
                        <span style={{ width: `${progress}%` }} />
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {budgetOpen ? <BudgetModal month={month} data={data} onClose={() => setBudgetOpen(false)} onSaved={setMessage} /> : null}
      {message ? <Snackbar tone="success" message={message} onClose={() => setMessage(null)} /> : null}
    </>
  )
}
