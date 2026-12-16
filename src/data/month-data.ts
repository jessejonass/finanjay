import 'server-only'
import { cache } from 'react'
import type { MonthKey } from '@/domain/month'
import { requireUser } from './current-user'
import { loadMonths, loadMonthView, type MonthStatus, type MonthView } from './month-view'
import { createSupabaseServer } from './supabase-server'

export const getMonthView = cache(async (month: MonthKey): Promise<MonthView | null> => {
  await requireUser()
  return loadMonthView(await createSupabaseServer(), month)
})

export async function getMonths(): Promise<MonthStatus[]> {
  await requireUser()
  return loadMonths(await createSupabaseServer())
}
