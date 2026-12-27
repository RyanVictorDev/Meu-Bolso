import { useEffect, useMemo, useState } from 'react'
import MonthlyTrendChart from '../components/charts/MonthlyTrendChart'
import type { MonthTotals } from '../components/charts/MonthlyTrendChart'
import CategoryIcon from '../components/icons/CategoryIcon'
import PageLoader from '../components/PageLoader'
import DateInput from '../components/ui/DateInput'
import PillTabs from '../components/ui/PillTabs'
import { countLabel, currentYearMonth, formatBRDate, formatBRLFromCents, shiftMonth, todayISO } from '../domain/finance'
import { useFinance } from '../services/useFinance'
import { useLocale } from '../i18n/useLocale'
import { getStoredLocale } from '../i18n/localeStorage'
import { localizeThrownErrorMessage, translate } from '../i18n/messages'

const TABS = [
  { value: 'resumo', label: 'Resumo' },
  { value: 'despesas', label: 'Despesas' },
  { value: 'metas', label: 'Metas' },
] as const

function currentMonthStartISO() {
  return `${currentYearMonth()}-01`
}

export default function GraficosPage() {
  const { loading, data, getTransactionSummary } = useFinance()
  const { t } = useLocale()
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('resumo')
  const [dateFrom, setDateFrom] = useState(currentMonthStartISO)
  const [dateTo, setDateTo] = useState(todayISO)
  const [summary, setSummary] = useState({
    receitasCents: 0,
    despesasCents: 0,
    count: 0,
    expensesByCategory: [] as Array<{ categoryName: string; amountCents: number }>,
  })
  const [trend, setTrend] = useState<MonthTotals[]>([])
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  const periodError = useMemo(
    () => (dateFrom && dateTo && dateFrom > dateTo ? t('ERR_DATE_FROM_AFTER_TO') : null),
    [dateFrom, dateTo, t],
  )

  useEffect(() => {
    if (loading || !data || periodError) return
    let active = true
    const loadSummary = async () => {
      setSummaryLoading(true)
      setSummaryError(null)
      try {
        const next = await getTransactionSummary({ dateFrom: dateFrom || undefined, dateTo: dateTo || undefined })
        if (active) setSummary(next)
      } catch (e) {
        if (!active) return
        const loc = getStoredLocale()
        setSummaryError(e instanceof Error ? localizeThrownErrorMessage(e.message, loc) : translate('ERR_SUMMARY_LOAD', loc))
      } finally {
        if (active) setSummaryLoading(false)
      }
    }
    void loadSummary()
    return () => {
      active = false
    }
  }, [data, dateFrom, dateTo, getTransactionSummary, loading, periodError])

  useEffect(() => {
    if (loading || !data) return
    let active = true
    const months = Array.from({ length: 6 }, (_, i) => shiftMonth(currentYearMonth(), i - 5))
    Promise.all(months.map((month) => getTransactionSummary({ month })))
      .then((items) => {
        if (active)
          setTrend(
            items.map((item, i) => ({ month: months[i], receitasCents: item.receitasCents, despesasCents: item.despesasCents })),
          )
      })
      .catch(() => {
        if (active) setTrend([])
      })
    return () => {
      active = false
    }
  }, [data, getTransactionSummary, loading])

  const totals = {
    receitas: summary.receitasCents,
    despesas: summary.despesasCents,
  }

  const topExpense = Math.max(1, ...summary.expensesByCategory.map((item) => item.amountCents))
  const activeGoals = data?.goals.filter((goal) => !goal.archived) ?? []

  const periodLabel = useMemo(() => {
    if (dateFrom && dateTo) return `${formatBRDate(dateFrom)} até ${formatBRDate(dateTo)}`
    if (dateFrom) return `A partir de ${formatBRDate(dateFrom)}`
    if (dateTo) return `Até ${formatBRDate(dateTo)}`
    return 'Todos os períodos'
  }, [dateFrom, dateTo])

  const resetToCurrentMonth = () => {
    setDateFrom(currentMonthStartISO())
    setDateTo(todayISO())
  }

  const clearPeriod = () => {
    setDateFrom('')
    setDateTo('')
  }

  if (loading || !data) {
    return (
      <>
        <h1 className="pageTitle">Gráficos</h1>
        <div className="card">
          <PageLoader />
        </div>
      </>
    )
  }

  return (
    <>
      <h1 className="pageTitle">Gráficos</h1>
      <div className="pageSubtitle">
        {periodLabel} · {countLabel(summary.count, 'transação', 'transações')}
      </div>

      <div className="filters">
        <PillTabs items={TABS} value={tab} onChange={setTab} />
        <div className="filtersDate">
          <DateInput value={dateFrom} onChange={setDateFrom} max={dateTo || undefined} />
        </div>
        <div className="filtersDate">
          <DateInput value={dateTo} onChange={setDateTo} min={dateFrom || undefined} />
        </div>
        <div className="filtersQuick">
          <button type="button" className="smallBtn" onClick={resetToCurrentMonth}>
            Mês atual
          </button>
          <button type="button" className="smallBtn" onClick={clearPeriod}>
            Tudo
          </button>
        </div>
      </div>

      {periodError ? (
        <div className="card">
          <div className="chartEmpty">{periodError}</div>
        </div>
      ) : summaryError ? (
        <div className="card">
          <div className="chartEmpty">{summaryError}</div>
        </div>
      ) : summaryLoading ? (
        <div className="card">
          <PageLoader />
        </div>
      ) : tab === 'resumo' ? (
        <div className="grid2 gridTrend">
          <section className="card">
            <h2 className="sectionTitle">Últimos 6 meses</h2>
            {trend.length ? <MonthlyTrendChart months={trend} /> : <div className="chartEmpty">Sem histórico para mostrar</div>}
          </section>
          <section className="card">
            <h2 className="sectionTitle">No período escolhido</h2>
            <dl className="totals">
              <div>
                <dt>Entrou</dt>
                <dd className="lineAmountIn sens">{formatBRLFromCents(totals.receitas)}</dd>
              </div>
              <div>
                <dt>Saiu</dt>
                <dd className="sens">{formatBRLFromCents(totals.despesas)}</dd>
              </div>
              <div>
                <dt>Sobrou</dt>
                <dd className="sens">{formatBRLFromCents(totals.receitas - totals.despesas)}</dd>
              </div>
            </dl>
          </section>
        </div>
      ) : tab === 'despesas' ? (
        <section className="card">
          <h2 className="sectionTitle">Para onde foi o dinheiro</h2>
          {summary.expensesByCategory.length === 0 ? (
            <div className="chartEmpty">Sem despesas neste período</div>
          ) : (
            <ul className="lines">
              {summary.expensesByCategory.map((item) => (
                <li className="budgetLine" key={item.categoryName}>
                  <span className="lineIcon">
                    <CategoryIcon
                      name={item.categoryName}
                      emoji={data.categories.find((c) => c.type === 'DESPESA' && c.name === item.categoryName)?.emoji}
                    />
                  </span>
                  <span className="lineText">
                    <span className="lineTitle">{item.categoryName}</span>
                    <span className="lineSub">
                      {Math.round((item.amountCents / Math.max(1, totals.despesas)) * 100)}% dos gastos
                    </span>
                  </span>
                  <span className="lineAmount sens">{formatBRLFromCents(item.amountCents)}</span>
                  <span className="meter" aria-hidden="true">
                    <span style={{ width: `${(item.amountCents / topExpense) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {!periodError && tab === 'metas' && activeGoals.length === 0 ? <div className="emptyState">Nenhuma meta ativa.</div> : null}

      {!periodError && tab === 'metas' ? (
        <div className="goalsGrid">
          {activeGoals.map((goal) => {
            const progress = Math.min(100, Math.floor((goal.currentCents / goal.targetCents) * 100))
            const periodContributedCents = goal.contributions
              .filter((contribution) => {
                if (dateFrom && contribution.contributedOn < dateFrom) return false
                if (dateTo && contribution.contributedOn > dateTo) return false
                return true
              })
              .reduce((acc, contribution) => acc + contribution.amountCents, 0)
            return (
              <div className="card goalCard" key={goal.id}>
                <div className="sectionTitle">{goal.name}</div>
                <div className="goalProgressBar">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="goalAmounts">
                  <strong>{progress}%</strong>
                  <span>
                    {formatBRLFromCents(goal.currentCents)} de {formatBRLFromCents(goal.targetCents)}
                  </span>
                </div>
                <div className="rowHint">Aportado no período: {formatBRLFromCents(periodContributedCents)}</div>
              </div>
            )
          })}
        </div>
      ) : null}
    </>
  )
}
