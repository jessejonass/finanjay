import type { MonthInput, SourceKind } from '../types'
import { entry, item, myInvoiceItem, paycheck } from './builders'

const SOURCE_KIND: Record<string, SourceKind> = { rent: 'fixed', internet: 'fixed' }

function entriesOf(personId: string, rows: [sourceId: string, amountCents: number][]) {
  return rows.map(([sourceId, amountCents]) =>
    entry({ personId, sourceId, sourceKind: SOURCE_KIND[sourceId] ?? 'card', amountCents }),
  )
}

/** A full month with fictional people and amounts. */
export const december: MonthInput = {
  month: '2026-12',
  months: ['2026-12'],
  entries: [
    ...entriesOf('ana', [['visa', 240_00], ['visa', 44_90], ['master', 86_40], ['rent', 500_00]]),
    ...entriesOf('bruno', [['master', 389_00], ['master', 190_00], ['internet', 60_00]]),
    ...entriesOf('carla', [['elo', 312_50], ['visa', 98_70], ['visa', 0]]),
    ...entriesOf('diego', [['elo', 129_00]]),
  ],
  records: [],
  bills: [
    { sourceId: 'rent', kind: 'fixed', amountCents: 1450_00 },
    { sourceId: 'visa', kind: 'card', amountCents: 1600_00 },
    { sourceId: 'master', kind: 'card', amountCents: 1200_50 },
    { sourceId: 'elo', kind: 'card', amountCents: 400_00 },
    { sourceId: 'internet', kind: 'fixed', amountCents: 100_00 },
  ],
  paychecks: [
    paycheck({
      name: 'Quinzenal',
      amountCents: 2000_00,
      items: [
        item({ amountCents: 800_00, offsetCents: 150_00 }),
        item({ amountCents: 700_00 }),
        item({ amountCents: 500_00 }),
      ].map((row) => ({ ...row, isPaid: true })),
    }),
    paycheck({
      name: 'Mensal',
      amountCents: 3000_00,
      items: [
        myInvoiceItem(),
        item({ amountCents: 600_00, offsetCents: 50_00 }),
        item({ amountCents: 250_25 }),
      ],
    }),
  ],
  standaloneOffsetsCents: [200_00, 100_00],
}
