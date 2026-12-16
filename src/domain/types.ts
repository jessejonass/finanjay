import type { MonthKey } from './month'

export const INVOICE_STATUSES = ['open', 'paid', 'unpaid', 'partial'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

/** `no_bill` is money lent outside any bill, such as PIX. */
export const SOURCE_KINDS = ['card', 'fixed', 'no_bill'] as const
export type SourceKind = (typeof SOURCE_KINDS)[number]

export type Entry = {
  id: string
  personId: string
  month: MonthKey
  sourceId: string
  sourceKind: SourceKind
  description: string
  amountCents: number
  installmentNumber: number | null
  installmentTotal: number | null
}

export type InvoiceRecord = {
  personId: string
  month: MonthKey
  status: InvoiceStatus
  paidCents: number | null
}

export type PersonInvoice = InvoiceRecord & {
  entriesCents: number
  carriedInCents: number
  totalCents: number
  carriedOutCents: number
}

export type Bill = {
  sourceId: string
  kind: 'card' | 'fixed'
  amountCents: number | null
}

export type PaycheckItem = {
  id: string
  kind: 'regular' | 'my_invoice'
  description: string
  bankId: string | null
  amountCents: number
  offsetCents: number
  isPaid: boolean
}

/** Items come already ordered. */
export type Paycheck = {
  id: string
  name: string
  amountCents: number
  items: PaycheckItem[]
}

export type MyInvoice = {
  billsCents: number
  peopleCents: number
  reservedCents: number
  coveredCents: number
  totalCents: number
  isIncomplete: boolean
}

export type PaycheckRow = PaycheckItem & {
  availableCents: number
  remainingCents: number
}

export type PaycheckSummary = {
  rows: PaycheckRow[]
  leftoverCents: number
  paidCount: number
}

export type Warning =
  | { type: 'card_exceeded'; sourceId: string; billCents: number; peopleCents: number }
  | { type: 'bill_missing'; sourceId: string }
  | { type: 'previous_open'; personIds: string[] }
  | { type: 'my_invoice_unassigned' }

/** `months`, `entries` and `records` cover every month up to `month`. */
export type MonthInput = {
  month: MonthKey
  months: MonthKey[]
  entries: Entry[]
  records: InvoiceRecord[]
  bills: Bill[]
  paychecks: Paycheck[]
  standaloneOffsetsCents: number[]
}

export type MonthSummary = {
  myInvoice: MyInvoice
  bills: Bill[]
  invoices: PersonInvoice[]
  paychecks: PaycheckSummary[]
  warnings: Warning[]
}
