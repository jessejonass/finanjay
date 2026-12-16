import { formatCents } from '@/domain/money'
import type { Subtotal } from '@/domain/subtotals'
import { ColorTag } from './ColorTag'

type SubtotalsProps = {
  label: string
  subtotals: Subtotal[]
  tags: { id: string; name: string; color: string }[]
  emptyLabel?: string
}

export function Subtotals({ label, subtotals, tags, emptyLabel = 'Sem banco' }: SubtotalsProps) {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-2 py-3 text-sm">
      {subtotals.map(({ key, totalCents }) => {
        const tag = tags.find((item) => item.id === key)
        return (
          <li key={key ?? 'none'} className="flex items-center gap-1.5">
            {tag ? <ColorTag name={tag.name} color={tag.color} /> : <span className="text-soft">{emptyLabel}</span>}
            <span>{formatCents(totalCents)}</span>
          </li>
        )
      })}
    </ul>
  )
}
