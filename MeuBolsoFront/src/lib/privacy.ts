import { useSyncExternalStore } from 'react'

const KEY = 'meubolso_hide_values'
const EVENT = 'meubolso:privacy'

/** Valores com a classe `sens` ficam borrados enquanto <html data-hide-values>. */
export function applyStoredPrivacy() {
  try {
    if (localStorage.getItem(KEY) === '1') document.documentElement.dataset.hideValues = ''
  } catch {
    /* ignore */
  }
}

function setHidden(hidden: boolean) {
  if (hidden) document.documentElement.dataset.hideValues = ''
  else delete document.documentElement.dataset.hideValues
  try {
    localStorage.setItem(KEY, hidden ? '1' : '0')
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback)
  return () => window.removeEventListener(EVENT, callback)
}

export function useHiddenValues() {
  const hidden = useSyncExternalStore(subscribe, () => 'hideValues' in document.documentElement.dataset)
  return { hidden, toggle: () => setHidden(!hidden) }
}
