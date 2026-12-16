export const THEME_COOKIE = 'theme'

const THEMES = ['light', 'dark'] as const

export type Theme = (typeof THEMES)[number]

export function parseTheme(value: string | undefined): Theme | undefined {
  return THEMES.find((theme) => theme === value)
}
