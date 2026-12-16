export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string }

const GENERIC_ERROR = 'Não foi possível salvar. Tente de novo.'

const MESSAGES: Record<string, string> = {
  month_closed: 'Este mês está fechado. Reabra para editar.',
  month_exists: 'Este mês já foi criado.',
  invalid_month: 'Só dá para criar o mês seguinte ao último.',
  invalid_installment: 'A parcela atual não pode passar do total.',
  not_found: 'Este item não existe mais. Atualize a página.',
}

export function toActionError(error: { message: string; code?: string }): string {
  if (error.message in MESSAGES) return MESSAGES[error.message]
  if (error.message.includes('paycheck_items_single_invoice')) {
    return 'Minha fatura já está em um recebimento deste mês.'
  }
  if (error.code === '23505') return 'Já existe um item com esse nome.'
  if (error.code === '23503') return 'Este item está em uso.'
  return GENERIC_ERROR
}
