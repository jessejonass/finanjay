export type Subtotal = { key: string | null; totalCents: number }

export function subtotalsBy<T>(
  items: readonly T[],
  key: (item: T) => string | null,
  amount: (item: T) => number,
): Subtotal[] {
  const totals = new Map<string | null, number>()
  for (const item of items) totals.set(key(item), (totals.get(key(item)) ?? 0) + amount(item))
  return [...totals].map(([group, totalCents]) => ({ key: group, totalCents }))
}
