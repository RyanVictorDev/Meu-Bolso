import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  formatBRLFromCents,
  formatBRDate,
  formatCurrencyInput,
  formatCurrencyInputFromCents,
  isValidISODate,
  MAX_AMOUNT_CENTS,
  countLabel,
  friendlyDay,
  parseAmountToCents,
  todayISO,
} from '../domain/finance'
import type { Transaction, TransactionType } from '../domain/finance'
import { useFinance } from '../services/useFinance'
import { useEnvironment } from '../services/useEnvironment'
import Button from '../components/ui/Button'
import ActionIconButton from '../components/ui/ActionIconButton'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DateInput from '../components/ui/DateInput'
import PillTabs from '../components/ui/PillTabs'
import TransactionLine from '../components/TransactionLine'
import EmptyState from '../components/ui/EmptyState'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import CategoryIcon from '../components/icons/CategoryIcon'
import Snackbar from '../components/ui/Snackbar'
import PageLoader from '../components/PageLoader'
import type { SnackbarTone } from '../components/ui/Snackbar'
import { useLocale } from '../i18n/useLocale'
import { getStoredLocale } from '../i18n/localeStorage'
import { localizeThrownErrorMessage, translate } from '../i18n/messages'

const TRANSACTION_DESCRIPTION_MAX_LENGTH = 240
const PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 350
const TYPES = [
  { value: 'DESPESA', label: 'Despesa' },
  { value: 'RECEITA', label: 'Receita' },
] as const

export default function TransacoesPage() {
  const currentMonth = useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }, [])
  const currentMonthStart = useMemo(() => `${currentMonth}-01`, [currentMonth])

  const { loading, data, listTransactions, addTransaction, updateTransaction, deleteTransaction } = useFinance()
  const { activeEnvironmentId, canEdit } = useEnvironment()
  const { t } = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const requestRef = useRef(0)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [dateFrom, setDateFrom] = useState(currentMonthStart)
  const [dateTo, setDateTo] = useState(todayISO())
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [transactionsLoading, setTransactionsLoading] = useState(false)
  const [transactionsError, setTransactionsError] = useState<string | null>(null)

  const [type, setType] = useState<TransactionType>('DESPESA')
  const [categoryId, setCategoryId] = useState<string>('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [occurredOn, setOccurredOn] = useState(todayISO())
  const [error, setError] = useState<string | null>(null)
  const [snackbar, setSnackbar] = useState<{ tone: SnackbarTone; message: string } | null>(null)

  const showSnackbar = (tone: SnackbarTone, message: string) => {
    setSnackbar({ tone, message })
  }

  const categoriesForType = useMemo(() => {
    if (!data) return []
    return data.categories.filter((c) => c.type === type).sort((a, b) => a.name.localeCompare(b.name))
  }, [data, type])

  const loadTransactions = async (nextPage = page, options?: { ignoreGlobalLoading?: boolean }) => {
    if ((!options?.ignoreGlobalLoading && loading) || !data || periodError) return
    const request = ++requestRef.current
    setTransactionsLoading(true)
    setTransactionsError(null)
    try {
      const result = await listTransactions({
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        search: debouncedSearch.trim() || undefined,
        page: nextPage,
        size: PAGE_SIZE,
      })
      // Uma busca mais nova já saiu: descarta esta resposta.
      if (request !== requestRef.current) return
      setTransactions(result.content)
      setTotalElements(result.totalElements)
      setTotalPages(result.totalPages)
      setPage(result.page)
    } catch (e) {
      if (request !== requestRef.current) return
      const loc = getStoredLocale()
      setTransactionsError(e instanceof Error ? localizeThrownErrorMessage(e.message, loc) : translate('ERR_TX_LIST_LOAD', loc))
      setTransactions([])
      setTotalElements(0)
      setTotalPages(0)
    } finally {
      if (request === requestRef.current) setTransactionsLoading(false)
    }
  }

  useEffect(() => {
    setPage(0)
  }, [dateFrom, dateTo, debouncedSearch, activeEnvironmentId])

  useEffect(() => {
    void loadTransactions(page)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, dateFrom, dateTo, debouncedSearch, activeEnvironmentId, loading, data])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search)
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
  }, [search])

  const periodError = useMemo(
    () => (dateFrom && dateTo && dateFrom > dateTo ? t('ERR_DATE_FROM_AFTER_TO') : null),
    [dateFrom, dateTo, t],
  )
  const periodLabel = useMemo(() => {
    if (dateFrom && dateTo) return `${formatBRDate(dateFrom)} até ${formatBRDate(dateTo)}`
    if (dateFrom) return `A partir de ${formatBRDate(dateFrom)}`
    if (dateTo) return `Até ${formatBRDate(dateTo)}`
    return 'Todos os períodos'
  }, [dateFrom, dateTo])

  const resetToCurrentMonth = () => {
    setDateFrom(currentMonthStart)
    setDateTo(todayISO())
  }

  const clearPeriod = () => {
    setDateFrom('')
    setDateTo('')
  }

  const resetForm = () => {
    setType('DESPESA')
    setCategoryId('')
    setDescription('')
    setAmount('')
    setOccurredOn(todayISO())
    setError(null)
    setEditingId(null)
  }

  const openForCreate = () => {
    resetForm()
    setOpen(true)
  }

  const wantsNew = searchParams.get('nova') === '1'
  useEffect(() => {
    if (!wantsNew || loading || !data) return
    const id = window.setTimeout(() => {
      setSearchParams({}, { replace: true })
      if (canEdit) openForCreate()
    }, 0)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsNew, loading, data, canEdit])

  const openForEdit = (tx: Transaction) => {
    setEditingId(tx.id)
    setType(tx.type)
    setCategoryId(tx.categoryId)
    setDescription(tx.description ?? '')
    setAmount(formatCurrencyInputFromCents(tx.amountCents))
    setOccurredOn(tx.occurredOn)
    setError(null)
    setDetailsId(null)
    setOpen(true)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setError(null)
    setSaving(true)
    try {
      const cents = parseAmountToCents(amount)
      if (!cents) throw new Error(t('ERR_AMOUNT_INVALID'))
      if (cents > MAX_AMOUNT_CENTS) throw new Error(t('ERR_AMOUNT_MAX'))
      if (!categoryId) throw new Error(t('ERR_CATEGORY_REQUIRED'))
      if (!occurredOn) throw new Error(t('ERR_DATE_INVALID'))
      if (!isValidISODate(occurredOn)) throw new Error(t('ERR_DATE_INVALID'))
      if (occurredOn < '2000-01-01' || occurredOn > '2200-12-31') {
        throw new Error(t('ERR_DATE_RANGE_CLIENT'))
      }
      if (description.trim().length > TRANSACTION_DESCRIPTION_MAX_LENGTH) {
        throw new Error(t('ERR_DESC_MAX_240'))
      }

      const payload = {
        type,
        categoryId,
        description: description.trim() || undefined,
        amountCents: cents,
        occurredOn,
      }

      const wasEditing = Boolean(editingId)
      if (editingId) {
        await updateTransaction(editingId, payload)
      } else {
        await addTransaction(payload)
      }

      setOpen(false)
      resetForm()
      await loadTransactions(wasEditing ? page : 0, { ignoreGlobalLoading: true })
      showSnackbar('success', wasEditing ? 'Transação atualizada com sucesso.' : 'Transação criada com sucesso.')
    } catch (e) {
      const loc = getStoredLocale()
      const message = e instanceof Error ? localizeThrownErrorMessage(e.message, loc) : translate('ERR_SAVE_TX', loc)
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDeleteTransaction = async () => {
    if (!deleteCandidateId || deleteLoading) return
    const deletedId = deleteCandidateId
    setDeleteLoading(true)
    setDeleteError(null)
    try {
      await deleteTransaction(deletedId)
      const nextPage = transactions.length <= 1 && page > 0 ? page - 1 : page
      await loadTransactions(nextPage, { ignoreGlobalLoading: true })
      setDeleteCandidateId(null)
      if (detailsId === deletedId) setDetailsId(null)
      showSnackbar('success', 'Transação excluída com sucesso.')
    } catch (e) {
      const loc = getStoredLocale()
      const message = e instanceof Error ? localizeThrownErrorMessage(e.message, loc) : translate('ERR_DELETE_TX', loc)
      setDeleteError(message)
    } finally {
      setDeleteLoading(false)
    }
  }

  if (loading || !data) {
    return (
      <>
        <h1 className="pageTitle">Transações</h1>
        <div className="card">
          <PageLoader />
        </div>
      </>
    )
  }

  const dayGroups: Array<{ day: string; items: Transaction[] }> = []
  for (const tx of transactions) {
    const last = dayGroups[dayGroups.length - 1]
    if (last?.day === tx.occurredOn) last.items.push(tx)
    else dayGroups.push({ day: tx.occurredOn, items: [tx] })
  }
  const filtering = Boolean(debouncedSearch.trim())

  return (
    <>
      <div className="pageHeaderRow pageHeaderInline">
        <div>
          <h1 className="pageTitle">Transações</h1>
          <div className="pageSubtitle">
            {periodLabel} · {countLabel(totalElements, 'transação', 'transações')}
          </div>
        </div>
        <Button className="hideOnPhone" onClick={openForCreate} disabled={!canEdit}>
          Nova transação
        </Button>
      </div>

      <div className="filters">
        <Input
          type="search"
          className="filtersSearch"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar descrição, categoria ou valor"
          aria-label="Buscar transações"
        />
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
        <EmptyState>{periodError}</EmptyState>
      ) : transactionsError ? (
        <div className="emptyState" role="alert">
          {transactionsError}{' '}
          <button type="button" className="smallBtn" onClick={() => void loadTransactions(page)}>
            Tentar novamente
          </button>
        </div>
      ) : transactionsLoading && transactions.length === 0 ? (
        <div className="card">
          <PageLoader />
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState>
          {filtering ? 'Nada encontrado com essa busca neste período.' : 'Nenhuma transação neste período.'}
        </EmptyState>
      ) : (
        <>
          <div className="card dayGroups" aria-busy={transactionsLoading}>
            {dayGroups.map(({ day, items }) => (
              <section key={day}>
                <h2 className="dayTitle">{friendlyDay(day)}</h2>
                <ul className="lines">
                  {items.map((tx) => (
                    <TransactionLine
                      key={tx.id}
                      tx={tx}
                      category={data.categories.find((c) => c.id === tx.categoryId)}
                      onOpen={() => setDetailsId(tx.id)}
                      actions={
                        canEdit ? (
                          <>
                            <ActionIconButton action="edit" onClick={() => openForEdit(tx)} aria-label="Editar transação" />
                            <ActionIconButton
                              action="delete"
                              onClick={() => {
                                setDeleteError(null)
                                setDeleteCandidateId(tx.id)
                              }}
                              aria-label="Excluir transação"
                            />
                          </>
                        ) : null
                      }
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {totalPages > 1 ? (
            <div className="toolbar" style={{ marginTop: 14 }}>
              <div className="muted" style={{ fontSize: 14 }}>
                Página {page + 1} de {Math.max(totalPages, 1)}
              </div>
              <div className="dateFilterActions">
                <button
                  type="button"
                  className="smallBtn"
                  disabled={page <= 0}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="smallBtn"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Próxima
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}

      {open ? (
        <Modal
          title={editingId ? 'Editar transação' : 'Nova transação'}
          onClose={() => {
            setOpen(false)
            resetForm()
          }}
        >
          <form onSubmit={(e) => void submit(e)}>
            <PillTabs
              items={TYPES}
              value={type}
              onChange={(next) => {
                if (next === type) return
                setType(next)
                setCategoryId('')
              }}
            />
            <label className="amountField">
              <span className="srOnly">Valor em reais</span>
              <span aria-hidden="true">R$</span>
              <input
                data-autofocus
                inputMode="numeric"
                placeholder="0,00"
                value={amount}
                onChange={(e) => setAmount(formatCurrencyInput(e.target.value))}
              />
            </label>

            <fieldset className="chips">
              <legend className="label">Categoria</legend>
              {categoriesForType.map((c) => (
                <label key={c.id} className="chip">
                  <input
                    type="radio"
                    name="category"
                    value={c.id}
                    checked={c.id === categoryId}
                    onChange={() => setCategoryId(c.id)}
                  />
                  <CategoryIcon name={c.name} emoji={c.emoji} />
                  {c.name}
                </label>
              ))}
            </fieldset>

            <div className="fieldGrid">
              <div className="field">
                <div className="label">Data</div>
                <DateInput value={occurredOn} onChange={setOccurredOn} required />
              </div>
              <label className="field">
                <span className="label">Descrição (opcional)</span>
                <Input
                  placeholder="Ex.: aluguel, mercado"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={TRANSACTION_DESCRIPTION_MAX_LENGTH}
                />
              </label>
            </div>

            {error ? (
              <div className="emptyState environmentError" role="alert">
                {error}
              </div>
            ) : null}

            <div className="formFooter">
              <button
                type="button"
                className="smallBtn"
                onClick={() => {
                  setOpen(false)
                  resetForm()
                }}
              >
                Cancelar
              </button>
              <button type="submit" className="btn" disabled={saving}>
                {saving
                  ? 'Salvando…'
                  : editingId
                    ? 'Salvar alterações'
                    : type === 'DESPESA'
                      ? 'Lançar despesa'
                      : 'Lançar receita'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {detailsId && data ? (
        <Modal title="Detalhes da transação" onClose={() => setDetailsId(null)}>
          {(() => {
            const tx = transactions.find((item) => item.id === detailsId)
            if (!tx) return <EmptyState>Transação não encontrada.</EmptyState>
            const cat = data.categories.find((c) => c.id === tx.categoryId)
            return (
              <div className="detailsGrid">
                <div>
                  <span className="detailsLabel">Tipo</span>
                  <strong>{tx.type === 'RECEITA' ? 'Receita' : 'Despesa'}</strong>
                </div>
                <div>
                  <span className="detailsLabel">Valor</span>
                  <strong className={tx.type === 'RECEITA' ? 'txAmountIn' : 'txAmountOut'}>
                    {tx.type === 'DESPESA' ? '-' : '+'}
                    {formatBRLFromCents(tx.amountCents)}
                  </strong>
                </div>
                <div>
                  <span className="detailsLabel">Categoria</span>
                  <strong>{cat?.name ?? 'Categoria'}</strong>
                </div>
                <div>
                  <span className="detailsLabel">Data da transação</span>
                  <strong>{formatBRDate(tx.occurredOn)}</strong>
                </div>
                <div>
                  <span className="detailsLabel">Criada em</span>
                  <strong>{new Date(tx.createdAt).toLocaleString('pt-BR')}</strong>
                </div>
                <div>
                  <span className="detailsLabel">Registrada por</span>
                  <strong>{tx.createdBy?.name ?? 'Usuário'}</strong>
                </div>
                <div className="detailsSpan">
                  <span className="detailsLabel">Descrição</span>
                  <strong>{tx.description || 'Sem descrição'}</strong>
                </div>
                {canEdit ? (
                  <div className="detailsActions detailsSpan">
                    <ActionIconButton action="edit" onClick={() => openForEdit(tx)} aria-label="Editar transação" />
                    <ActionIconButton
                      action="delete"
                      onClick={() => {
                        setDeleteError(null)
                        setDeleteCandidateId(tx.id)
                      }}
                      aria-label="Excluir transação"
                    />
                  </div>
                ) : null}
              </div>
            )
          })()}
        </Modal>
      ) : null}

      {deleteCandidateId ? (
        <ConfirmDialog
          title="Excluir transação?"
          description="Esta transação será removida definitivamente. Essa ação não pode ser desfeita."
          confirmLabel="Excluir"
          loading={deleteLoading}
          errorMessage={deleteError}
          onCancel={() => {
            setDeleteError(null)
            setDeleteCandidateId(null)
          }}
          onConfirm={() => void confirmDeleteTransaction()}
        />
      ) : null}

      {snackbar ? <Snackbar tone={snackbar.tone} message={snackbar.message} onClose={() => setSnackbar(null)} /> : null}
    </>
  )
}
