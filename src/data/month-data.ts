import 'server-only'
import { cache } from 'react'
import { demoHistory, demoMonths } from '@/demo/demo-account'
import { isDemoMode } from '@/demo/demo-mode'
import type { MonthKey } from '@/domain/month'
import { requireUser } from './current-user'
import { buildMonthView, loadMonths, loadMonthView, type MonthStatus, type MonthView } from './month-view'
import { createSupabaseServer } from './supabase-server'

export const getMonthView = cache(async (month: MonthKey): Promise<MonthView | null> => {
  if (isDemoMode) return buildMonthView(month, demoHistory, demoMonths[month])
  await requireUser()
  return loadMonthView(await createSupabaseServer(), month)
})

export async function getMonths(): Promise<MonthStatus[]> {
  if (isDemoMode) return demoHistory.months
  await requireUser()
  return loadMonths(await createSupabaseServer())
}
