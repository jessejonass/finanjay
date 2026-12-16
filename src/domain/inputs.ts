import { z } from 'zod'
import { isMonthKey } from './month'
import { INVOICE_STATUSES, SOURCE_KINDS } from './types'

const MAX_CENTS = 1_000_000_000

const id = z.uuid('Escolha uma opção da lista.')
const cents = z.number().int().min(0, 'O valor não pode ser negativo.').max(MAX_CENTS, 'O valor é alto demais.')
const month = z.string().refine(isMonthKey, 'Mês inválido.')
const name = z.string().trim().min(1, 'Preencha o nome.').max(60, 'Use até 60 caracteres no nome.')
const description = z.string().trim().min(1, 'Preencha a descrição.').max(120, 'Use até 120 caracteres na descrição.')
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Cor inválida.')
const scope = z.enum(['this', 'this_and_next'])

export const personInput = z.object({ id: id.optional(), name })
export const billSourceInput = z.object({ id: id.optional(), name, color, kind: z.enum(SOURCE_KINDS) })
export const bankInput = z.object({ id: id.optional(), name, color })
export const removeRegistryInput = z.object({ type: z.enum(['person', 'bill_source', 'bank']), id })

const installment = z.number('Preencha as parcelas.').int().min(1, 'A parcela começa em 1.').max(120, 'Use até 120 parcelas.')

export const createEntryInput = z
  .object({
    personId: id,
    sourceId: id,
    description,
    amountCents: cents,
    month,
    kind: z.enum(['single', 'installment', 'recurring']),
    installmentNumber: installment.nullable(),
    installmentTotal: installment.nullable(),
  })
  .refine(
    ({ kind, installmentNumber, installmentTotal }) =>
      kind !== 'installment' ||
      (installmentNumber !== null && installmentTotal !== null && installmentNumber <= installmentTotal),
    'A parcela atual não pode passar do total.',
  )
export const updateEntryInput = z.object({ entryId: id, scope, sourceId: id, description, amountCents: cents })
export const deleteEntryInput = z.object({ entryId: id, scope })

export const invoiceStatusInput = z.object({
  personId: id,
  month,
  status: z.enum(INVOICE_STATUSES),
  paidCents: cents.optional(),
})

export const billAmountInput = z.object({ month, sourceId: id, amountCents: cents.nullable() })

export const paycheckInput = z.object({
  id: id.optional(),
  month,
  name,
  amountCents: cents,
  repeatsMonthly: z.boolean(),
})

export const paycheckItemInput = z
  .object({
    id: id.optional(),
    paycheckId: id,
    month,
    kind: z.enum(['regular', 'my_invoice']),
    description,
    bankId: id.nullable(),
    amountCents: cents,
    offsetCents: cents,
  })
  .refine(({ amountCents, offsetCents }) => offsetCents <= amountCents, 'O abate não pode ser maior que o valor do item.')

export const itemPaidInput = z.object({ id, isPaid: z.boolean() })
export const reorderInput = z.object({ paycheckId: id, itemIds: z.array(id) })
export const standaloneOffsetInput = z.object({ id: id.optional(), month, description, amountCents: cents })

export const monthInput = z.object({ month })
export const monthClosedInput = z.object({ month, isClosed: z.boolean() })

export const noteTableInput = z.object({ id: id.optional(), title: name })
export const noteRowInput = z.object({ id: id.optional(), noteTableId: id, description, amountCents: cents })

export const idInput = z.object({ id })

export type PersonInput = z.input<typeof personInput>
export type BillSourceInput = z.input<typeof billSourceInput>
export type BankInput = z.input<typeof bankInput>
export type RemoveRegistryInput = z.input<typeof removeRegistryInput>
export type CreateEntryInput = z.input<typeof createEntryInput>
export type UpdateEntryInput = z.input<typeof updateEntryInput>
export type DeleteEntryInput = z.input<typeof deleteEntryInput>
export type InvoiceStatusInput = z.input<typeof invoiceStatusInput>
export type BillAmountInput = z.input<typeof billAmountInput>
export type PaycheckInput = z.input<typeof paycheckInput>
export type PaycheckItemInput = z.input<typeof paycheckItemInput>
export type ItemPaidInput = z.input<typeof itemPaidInput>
export type ReorderInput = z.input<typeof reorderInput>
export type StandaloneOffsetInput = z.input<typeof standaloneOffsetInput>
export type MonthInputValue = z.input<typeof monthInput>
export type MonthClosedInput = z.input<typeof monthClosedInput>
export type NoteTableInput = z.input<typeof noteTableInput>
export type NoteRowInput = z.input<typeof noteRowInput>
export type IdInput = z.input<typeof idInput>
