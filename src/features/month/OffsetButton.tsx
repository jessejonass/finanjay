'use client'

import { deleteStandaloneOffset, saveStandaloneOffset } from '@/actions/bills'
import { AmountForm, type AmountItem } from '@/components/AmountForm'
import { editableStyles } from '@/components/button'
import { ModalButton } from '@/components/Modal'
import type { MonthKey } from '@/domain/month'

export function OffsetButton({ month, item }: { month: MonthKey; item?: AmountItem }) {
  return (
    <ModalButton
      label={item?.description ?? 'Adicionar valor avulso'}
      ariaLabel={item && `Editar ${item.description}`}
      title={item ? 'Editar valor avulso' : 'Adicionar valor avulso'}
      className={item ? editableStyles : 'min-h-11 px-1 font-medium text-reserve-ink'}
    >
      {(close) => (
        <AmountForm
          item={item}
          onSave={(input) => saveStandaloneOffset({ ...input, month })}
          onRemove={deleteStandaloneOffset}
          onDone={close}
        />
      )}
    </ModalButton>
  )
}
