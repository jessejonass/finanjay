'use client'

import { MoonIcon, SunIcon } from '@/components/icons'
import { parseTheme, THEME_COOKIE, type Theme } from './theme'

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365

function currentTheme(): Theme {
  const chosen = parseTheme(document.documentElement.dataset.theme)
  return chosen ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}

function toggleTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  // A cookie, so the server already renders the chosen theme and the page never flashes.
  document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax`
}

/** CSS picks the icon and the label, because the server does not know the theme of the device. */
export function ThemeButton() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="-mx-3 grid size-11 flex-none place-items-center rounded-lg hover:bg-white/10"
    >
      <span className="dark:hidden">
        <MoonIcon className="size-5" />
        <span className="sr-only">Usar tema escuro</span>
      </span>
      <span className="hidden dark:block">
        <SunIcon className="size-5" />
        <span className="sr-only">Usar tema claro</span>
      </span>
    </button>
  )
}
