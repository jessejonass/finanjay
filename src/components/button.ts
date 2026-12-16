const BASE = 'inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-medium disabled:opacity-60'

export const buttonStyles = {
  primary: `${BASE} bg-people text-white hover:bg-ink`,
  secondary: `${BASE} border border-line bg-sheet hover:border-soft`,
  danger: `${BASE} border border-line bg-sheet text-mine hover:border-mine`,
} as const

export const inputStyles =
  'min-h-11 w-full rounded-lg border border-[#8b92ad] bg-sheet px-3 text-base text-ink disabled:opacity-60'
