const BASE = 'inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-medium disabled:opacity-60'

export const buttonStyles = {
  primary: `${BASE} bg-people text-white hover:bg-people-hover`,
  secondary: `${BASE} border border-line bg-sheet hover:border-soft`,
  danger: `${BASE} border border-line bg-sheet text-mine-ink hover:border-mine`,
} as const

export const inputStyles =
  'min-h-11 w-full rounded-lg border border-field bg-sheet px-3 text-base text-ink disabled:opacity-60'

/** Text of an item that opens its editor. */
export const editableStyles =
  'min-h-8 text-left underline decoration-line decoration-2 underline-offset-4 hover:decoration-soft'
