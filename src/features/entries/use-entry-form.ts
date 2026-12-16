'use client'

import { useState } from 'react'
import { createEntry, deleteEntry, updateEntry } from '@/actions/entries'
import { INVALID_MONEY } from '@/components/form'
import { useAction } from '@/components/use-action'
import type { EntryScope, PurchaseKind } from '@/data/database.types'
import type { BillSource, MonthEntry, Person } from '@/data/month-view'
import { formatCents, parseMoneyToCents } from '@/domain/money'
import type { MonthKey } from '@/domain/month'

const LAST_SOURCE_KEY = 'finanjay:last-source'

export type EntryFormOptions = {
  month: MonthKey
  people: Person[]
  sources: BillSource[]
  entry?: MonthEntry
  personId?: string
  onDone: () => void
}

export function useEntryForm({ month, people, sources, entry, personId, onDone }: EntryFormOptions) {
  const activePeople = people.filter((person) => !person.isArchived)
  const availableSources = sources.filter((source) => !source.isArchived || source.id === entry?.sourceId)

  const [values, setValues] = useState(() => {
    const lastSource = availableSources.find((source) => source.id === localStorage.getItem(LAST_SOURCE_KEY))
    return {
      personId: personId ?? activePeople[0]?.id ?? '',
      description: entry?.description ?? '',
      amount: entry ? formatCents(entry.amountCents) : '',
      sourceId: entry?.sourceId ?? (lastSource ?? availableSources[0])?.id ?? '',
      kind: 'single' as PurchaseKind,
      installmentNumber: '1',
      installmentTotal: '2',
      scope: 'this' as EntryScope,
    }
  })
  const set = (changes: Partial<typeof values>) => setValues((current) => ({ ...current, ...changes }))

  const creation = useAction(createEntry, onDone)
  const update = useAction(updateEntry, onDone)
  const removal = useAction(deleteEntry, onDone)
  const save = entry ? update : creation

  function submit() {
    const amountCents = parseMoneyToCents(values.amount)
    if (amountCents === null) return save.setError(INVALID_MONEY)

    const { description, sourceId, scope, kind } = values
    localStorage.setItem(LAST_SOURCE_KEY, sourceId)

    if (entry) return update.run({ entryId: entry.id, scope, sourceId, description, amountCents })
    creation.run({
      personId: values.personId,
      sourceId,
      description,
      amountCents,
      month,
      kind,
      installmentNumber: kind === 'installment' ? Number(values.installmentNumber) : null,
      installmentTotal: kind === 'installment' ? Number(values.installmentTotal) : null,
    })
  }

  return {
    values,
    set,
    activePeople,
    availableSources,
    repeats: entry !== undefined && entry.purchaseKind !== 'single',
    submit,
    remove: () => entry && removal.run({ entryId: entry.id, scope: values.scope }),
    isPending: save.isPending || removal.isPending,
    error: save.error ?? removal.error,
  }
}
