import { ColorTag } from '@/components/ColorTag'
import type { BillSource, MonthEntry, Person } from '@/data/month-view'
import { formatCents } from '@/domain/money'
import type { MonthKey } from '@/domain/month'
import { EditEntryButton, EditEntryIconButton } from './EntryButtons'

function repetitionLabel(entry: MonthEntry): string | null {
  if (entry.purchaseKind === 'installment') return `${entry.installmentNumber}/${entry.installmentTotal}`
  return entry.purchaseKind === 'recurring' ? 'Todo mês' : null
}

type EntryListProps = {
  entries: MonthEntry[]
  month: MonthKey
  people: Person[]
  sources: BillSource[]
  isReadOnly: boolean
}

export function EntryList({ entries, month, people, sources, isReadOnly }: EntryListProps) {
  return (
    <ul className="divide-y divide-[#d5daea] text-sm">
      {entries.map((entry) => {
        const source = sources.find((item) => item.id === entry.sourceId)!
        return (
          <li key={entry.id} className="flex min-h-10 items-center gap-3 py-1.5">
            <span className="flex flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
              {isReadOnly ? (
                entry.description
              ) : (
                <EditEntryButton entry={entry} month={month} people={people} sources={sources} />
              )}
              <ColorTag name={source.name} color={source.color} />
              <span className="text-soft">{repetitionLabel(entry)}</span>
            </span>
            {formatCents(entry.amountCents)}
            {!isReadOnly && <EditEntryIconButton entry={entry} month={month} people={people} sources={sources} />}
          </li>
        )
      })}
    </ul>
  )
}
