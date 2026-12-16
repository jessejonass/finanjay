import Link from 'next/link'
import type { ReactNode } from 'react'
import type { MonthStatus } from '@/data/month-view'
import { formatMonth, type MonthKey } from '@/domain/month'

type MonthTabsProps = { months: MonthStatus[]; current: MonthKey; action?: ReactNode }

export function MonthTabs({ months, current, action }: MonthTabsProps) {
  return (
    <div className="flex items-end gap-2 pt-5">
      <nav aria-label="Meses" className="min-w-0 overflow-x-auto">
        <ul className="flex gap-1">
          {months.toReversed().map(({ month, isClosed }) => (
            <li key={month}>
              <Link
                href={`/months/${month}`}
                aria-current={month === current ? 'page' : undefined}
                className="block whitespace-nowrap rounded-t-[10px] px-4 py-2.5 text-soft aria-[current]:bg-sheet aria-[current]:font-medium aria-[current]:text-ink"
              >
                {formatMonth(month)}
                {isClosed && ' (fechado)'}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {action}
    </div>
  )
}
