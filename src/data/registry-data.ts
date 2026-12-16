import 'server-only'
import { demoHistory } from '@/demo/demo-account'
import { isVisitor } from './current-user'
import { loadRegistry, type Registry } from './month-view'
import { buildPersonView, loadPersonView, type PersonView } from './person-view'
import { createSupabaseServer } from './supabase-server'

export async function getRegistry(): Promise<Registry> {
  if (await isVisitor()) return demoHistory.registry
  return loadRegistry(await createSupabaseServer())
}

export async function getPersonView(personId: string): Promise<PersonView | null> {
  if (await isVisitor()) return buildPersonView(personId, demoHistory)
  return loadPersonView(await createSupabaseServer(), personId)
}
