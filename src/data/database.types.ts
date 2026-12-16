import type { InvoiceStatus, SourceKind } from '@/domain/types'

export type PurchaseKind = 'single' | 'installment' | 'recurring'

type Table<Row extends { id: string }, Optional extends keyof Row = never> = {
  Row: Row
  Insert: Omit<Row, 'id' | Optional> & Partial<Pick<Row, 'id' | Optional>>
  Update: Partial<Row>
  Relationships: []
}

type Fn<Args, Returns = undefined> = { Args: Args; Returns: Returns }

/** Mirrors supabase/migrations. Update both together. */
export type Database = {
  public: {
    Tables: {
      bill_sources: Table<
        { id: string; name: string; kind: SourceKind; color: string; is_archived: boolean; created_at: string },
        'is_archived' | 'created_at'
      >
      banks: Table<
        { id: string; name: string; color: string; is_archived: boolean; created_at: string },
        'is_archived' | 'created_at'
      >
      people: Table<
        { id: string; name: string; is_archived: boolean; created_at: string },
        'is_archived' | 'created_at'
      >
      months: Table<{ id: string; month: string; is_closed: boolean }, 'is_closed'>
      monthly_bills: Table<{ id: string; month: string; source_id: string; amount_cents: number | null }>
      purchases: Table<
        {
          id: string
          person_id: string
          source_id: string
          description: string
          kind: PurchaseKind
          amount_cents: number
          start_month: string
          end_month: string | null
          installment_total: number | null
          created_at: string
        },
        'end_month' | 'installment_total' | 'created_at'
      >
      purchase_entries: Table<
        {
          id: string
          purchase_id: string
          person_id: string
          source_id: string
          description: string
          month: string
          amount_cents: number
          installment_number: number | null
          created_at: string
        },
        'installment_number' | 'created_at'
      >
      person_invoices: Table<
        { id: string; person_id: string; month: string; status: InvoiceStatus; paid_cents: number | null },
        'paid_cents'
      >
      paychecks: Table<
        { id: string; month: string; name: string; amount_cents: number; position: number; repeats_monthly: boolean },
        'repeats_monthly'
      >
      paycheck_items: Table<
        {
          id: string
          paycheck_id: string
          month: string
          kind: 'regular' | 'my_invoice'
          description: string
          bank_id: string | null
          amount_cents: number
          offset_cents: number
          is_paid: boolean
          position: number
        },
        'kind' | 'bank_id' | 'amount_cents' | 'offset_cents' | 'is_paid'
      >
      standalone_offsets: Table<
        { id: string; month: string; description: string; amount_cents: number; created_at: string },
        'created_at'
      >
      note_tables: Table<{ id: string; title: string; created_at: string }, 'created_at'>
      note_rows: Table<
        { id: string; note_table_id: string; description: string; amount_cents: number; created_at: string },
        'created_at'
      >
    }
    Views: Record<never, never>
    Functions: {
      create_first_month: Fn<{ p_month: string }>
      create_next_month: Fn<{ p_expected: string }>
      delete_last_month: Fn<{ p_month: string }>
      set_month_closed: Fn<{ p_month: string; p_closed: boolean }>
      create_purchase: Fn<
        {
          p_person_id: string
          p_source_id: string
          p_description: string
          p_kind: PurchaseKind
          p_amount_cents: number
          p_month: string
          p_installment_number: number | null
          p_installment_total: number | null
        },
        string
      >
      update_entry: Fn<{
        p_entry_id: string
        p_scope: EntryScope
        p_source_id: string
        p_description: string
        p_amount_cents: number
      }>
      delete_entry: Fn<{ p_entry_id: string; p_scope: EntryScope }>
      create_bill_source: Fn<{ p_name: string; p_kind: SourceKind; p_color: string }, string>
      remove_bill_source: Fn<{ p_id: string }, 'deleted' | 'archived'>
      reorder_items: Fn<{ p_paycheck_id: string; p_item_ids: string[] }>
    }
  }
}

export type EntryScope = 'this' | 'this_and_next'
