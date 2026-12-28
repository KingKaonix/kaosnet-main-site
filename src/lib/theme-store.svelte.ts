export type Theme = 'light' | 'dark'

const storageKey = 'kaosnet-theme'

function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  const stored = window.localStorage.getItem(storageKey)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const theme = $state({ current: initialTheme() })

export function setTheme(next: Theme) {
  theme.current = next
  if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, next)
}

export function toggleTheme() {
  setTheme(theme.current === 'dark' ? 'light' : 'dark')
}
