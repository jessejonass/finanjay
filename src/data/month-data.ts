import 'server-only'
import { cache } from 'react'
import { demoHistory, demoMonths } from '@/demo/demo-account'
import type { MonthKey } from '@/domain/month'
import { isVisitor } from './current-user'
import { buildMonthView, loadMonths, loadMonthView, type MonthStatus, type MonthView } from './month-view'
import { createSupabaseServer } from './supabase-server'

export const getMonthView = cache(async (month: MonthKey): Promise<MonthView | null> => {
  if (await isVisitor()) return buildMonthView(month, demoHistory, demoMonths[month])
  return loadMonthView(await createSupabaseServer(), month)
})

export async function getMonths(): Promise<MonthStatus[]> {
  if (await isVisitor()) return demoHistory.months
  return loadMonths(await createSupabaseServer())
}
