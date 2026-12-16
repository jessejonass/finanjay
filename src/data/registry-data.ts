import 'server-only'
import { requireUser } from './current-user'
import { loadRegistry, type Registry } from './month-view'
import { loadPersonView, type PersonView } from './person-view'
import { createSupabaseServer } from './supabase-server'

export async function getRegistry(): Promise<Registry> {
  await requireUser()
  return loadRegistry(await createSupabaseServer())
}

export async function getPersonView(personId: string): Promise<PersonView | null> {
  await requireUser()
  return loadPersonView(await createSupabaseServer(), personId)
}
