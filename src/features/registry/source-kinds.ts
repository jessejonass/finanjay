import type { SourceKind } from '@/domain/types'

export const SOURCE_KIND_LABELS: Record<SourceKind, string> = {
  card: 'Cartão',
  fixed: 'Valor fixo',
  no_bill: 'Sem fatura, como PIX',
}
