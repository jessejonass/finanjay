import type { InvoiceStatus } from '@/domain/types'

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  open: 'Em aberto',
  paid: 'Paga',
  unpaid: 'Não paga',
  partial: 'Parcial',
}
