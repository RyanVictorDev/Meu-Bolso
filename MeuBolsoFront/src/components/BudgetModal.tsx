import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  countLabel,
  formatBRLFromCents,
  formatCurrencyInput,
  formatCurrencyInputFromCents,
  MAX_AMOUNT_CENTS,
  monthNameFromYYYYMM,
  parseAmountToCents,
} from '../domain/finance'
import type { FinanceData } from '../domain/finance'
import { useFinance } from '../services/useFinance'
import { getStoredLocale } from '../i18n/localeStorage'
import { localizeThrownErrorMessage } from '../i18n/messages'
import CategoryIcon from './icons/CategoryIcon'
import Input from './ui/Input'
import Modal from './ui/Modal'

export default function BudgetModal({
  month,
  data,
  onClose,
  onSaved,
}: {
  month: string
  data: FinanceData
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const { setBudgetLimit } = useFinance()
  const categories = useMemo(
    () => data.categories.filter((c) => c.type === 'DESPESA').sort((a, b) => a.name.localeCompare(b.name)),
    [data.categories],
  )
  const limitsOf = (target: string) =>
    Object.fromEntries(
      data.budgets.filter((b) => b.month === target && b.limitCents > 0).map((b) => [b.categoryId, b.limitCents]),
    )

  const [saved] = useState<Record<string, number>>(() => limitsOf(month))
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(saved).map(([id, cents]) => [id, formatCurrencyInputFromCents(cents)])),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const previousMonth = data.budgets
    .filter((b) => b.month < month && b.limitCents > 0)
    .map((b) => b.month)
    .sort()
    .at(-1)

  const centsOf = (id: string) => parseAmountToCents(values[id] ?? '') ?? 0
  const total = categories.reduce((acc, c) => acc + centsOf(c.id), 0)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    const changed = categories.filter((c) => centsOf(c.id) !== (saved[c.id] ?? 0))
    if (changed.some((c) => centsOf(c.id) > MAX_AMOUNT_CENTS)) {
      setError('Um dos limites passa do valor máximo permitido.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      for (const category of changed) {
        await setBudgetLimit({ month, categoryId: category.id, limitCents: centsOf(category.id) })
      }
      onSaved(
        changed.length
          ? `Orçamento salvo: ${countLabel(changed.length, 'categoria', 'categorias')}.`
          : 'Nada mudou no orçamento.',
      )
      onClose()
    } catch (e) {
      setError(
        e instanceof Error ? localizeThrownErrorMessage(e.message, getStoredLocale()) : 'Não foi possível salvar o orçamento.',
      )
      setSaving(false)
    }
  }

  return (
    <Modal title={`Orçamento de ${monthNameFromYYYYMM(month)}`} onClose={() => !saving && onClose()}>
      <form onSubmit={(e) => void submit(e)}>
        <p className="muted modalLead">Quanto você quer gastar, no máximo, em cada categoria. Deixe vazio para não limitar.</p>
        {previousMonth ? (
          <button
            type="button"
            className="smallBtn"
            onClick={() =>
              setValues(
                Object.fromEntries(
                  Object.entries(limitsOf(previousMonth)).map(([id, cents]) => [id, formatCurrencyInputFromCents(cents)]),
                ),
              )
            }
          >
            Copiar de {monthNameFromYYYYMM(previousMonth)}
          </button>
        ) : null}
        <div className="budgetFields">
          {categories.map((category) => (
            <label className="budgetField" key={category.id}>
              <span className="lineIcon">
                <CategoryIcon name={category.name} emoji={category.emoji} />
              </span>
              <span className="budgetFieldName">{category.name}</span>
              <Input
                inputMode="numeric"
                placeholder="Sem limite"
                aria-label={`Limite de ${category.name} em reais`}
                value={values[category.id] ?? ''}
                onChange={(e) => setValues((current) => ({ ...current, [category.id]: formatCurrencyInput(e.target.value) }))}
              />
            </label>
          ))}
        </div>
        {error ? (
          <div className="emptyState environmentError" role="alert">
            {error}
          </div>
        ) : null}
        <div className="formFooter">
          <span className="muted">
            Total <strong>{formatBRLFromCents(total)}</strong>
          </span>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar orçamento'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
