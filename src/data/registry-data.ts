import 'server-only'
import { demoHistory } from '@/demo/demo-account'
import { isDemoMode } from '@/demo/demo-mode'
import { requireUser } from './current-user'
import { loadRegistry, type Registry } from './month-view'
import { buildPersonView, loadPersonView, type PersonView } from './person-view'
import { createSupabaseServer } from './supabase-server'

export async function getRegistry(): Promise<Registry> {
  if (isDemoMode) return demoHistory.registry
  await requireUser()
  return loadRegistry(await createSupabaseServer())
}

export async function getPersonView(personId: string): Promise<PersonView | null> {
  if (isDemoMode) return buildPersonView(personId, demoHistory)
  await requireUser()
  return loadPersonView(await createSupabaseServer(), personId)
}
