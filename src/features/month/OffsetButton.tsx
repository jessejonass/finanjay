'use client'

import { deleteStandaloneOffset, saveStandaloneOffset } from '@/actions/bills'
import { AmountForm, type AmountItem } from '@/components/AmountForm'
import { editableStyles } from '@/components/button'
import { ModalButton } from '@/components/Modal'
import { PencilButton } from '@/components/PencilButton'
import type { MonthKey } from '@/domain/month'

const EDIT_TITLE = 'Editar valor avulso'

type OffsetButtonProps = { month: MonthKey; item?: AmountItem }

function OffsetForm({ month, item, onDone }: OffsetButtonProps & { onDone: () => void }) {
  return (
    <AmountForm
      item={item}
      onSave={(input) => saveStandaloneOffset({ ...input, month })}
      onRemove={deleteStandaloneOffset}
      onDone={onDone}
    />
  )
}

export function OffsetButton(props: OffsetButtonProps) {
  const { item } = props
  return (
    <ModalButton
      label={item?.description ?? 'Adicionar valor avulso'}
      title={item ? EDIT_TITLE : 'Adicionar valor avulso'}
      className={item ? editableStyles : 'min-h-11 px-1 font-medium text-reserve-ink'}
    >
      {(close) => <OffsetForm {...props} onDone={close} />}
    </ModalButton>
  )
}

export function OffsetPencil(props: { month: MonthKey; item: AmountItem }) {
  return (
    <PencilButton label={`Editar ${props.item.description}`} title={EDIT_TITLE}>
      {(close) => <OffsetForm {...props} onDone={close} />}
    </PencilButton>
  )
}
