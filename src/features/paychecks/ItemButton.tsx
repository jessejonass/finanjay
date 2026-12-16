'use client'

import { buttonStyles, editableStyles } from '@/components/button'
import { ConfirmButton, Field, Form, MoneyInput, Select, TextInput } from '@/components/form'
import { ModalButton } from '@/components/Modal'
import { PencilButton } from '@/components/PencilButton'
import { useItemForm, type ItemFormOptions } from './use-item-form'

function ItemForm(options: ItemFormOptions) {
  const form = useItemForm(options)
  const { values, set, isPending } = form
  const { item, banks, canAddInvoice, onDone } = options

  return (
    <Form
      onSubmit={form.submit}
      onCancel={onDone}
      isPending={isPending}
      error={form.error}
      danger={
        item && (
          <ConfirmButton
            label="Apagar"
            confirmLabel="Confirmar exclusão"
            disabled={isPending}
            onConfirm={form.remove}
          />
        )
      }
    >
      {item && (
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!form.canMoveUp || isPending}
            className={buttonStyles.secondary}
            onClick={() => form.move(-1)}
          >
            Subir
          </button>
          <button
            type="button"
            disabled={!form.canMoveDown || isPending}
            className={buttonStyles.secondary}
            onClick={() => form.move(1)}
          >
            Descer
          </button>
        </div>
      )}
      {!item && canAddInvoice && (
        <label className="flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            checked={values.isInvoice}
            onChange={(event) => set({ isInvoice: event.target.checked })}
            className="size-5 accent-people"
          />
          Minha fatura
        </label>
      )}
      {values.isInvoice ? (
        <p className="text-soft">O valor é calculado sozinho: faturas menos pessoas e o que já está separado.</p>
      ) : (
        <>
          <Field label="Descrição">
            <TextInput
              required
              maxLength={120}
              value={values.description}
              onChange={(event) => set({ description: event.target.value })}
            />
          </Field>
          <Field label="Valor">
            <MoneyInput required value={values.amount} onChange={(event) => set({ amount: event.target.value })} />
          </Field>
          <Field label="Quanto abate da fatura" hint="Esta parte entra em Já separado e diminui a sua fatura.">
            <MoneyInput value={values.offset} onChange={(event) => set({ offset: event.target.value })} />
          </Field>
        </>
      )}
      <Field label="Banco">
        <Select value={values.bankId} onChange={(event) => set({ bankId: event.target.value })}>
          <option value="">Sem banco</option>
          {banks
            .filter((bank) => !bank.isArchived || bank.id === item?.bankId)
            .map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name}
              </option>
            ))}
        </Select>
      </Field>
    </Form>
  )
}

const EDIT_TITLE = 'Editar item'

type ItemButtonProps = Omit<ItemFormOptions, 'onDone'>

export function ItemButton(props: ItemButtonProps) {
  const { item } = props
  return (
    <ModalButton
      label={item?.description ?? 'Adicionar item'}
      title={item ? EDIT_TITLE : `Adicionar item em ${props.paycheck.name}`}
      className={item ? editableStyles : 'min-h-11 px-1 font-medium text-mine-ink'}
    >
      {(close) => <ItemForm {...props} onDone={close} />}
    </ModalButton>
  )
}

export function ItemPencil(props: ItemButtonProps & { item: NonNullable<ItemButtonProps['item']> }) {
  return (
    <PencilButton label={`Editar ${props.item.description}`} title={EDIT_TITLE}>
      {(close) => <ItemForm {...props} onDone={close} />}
    </PencilButton>
  )
}
