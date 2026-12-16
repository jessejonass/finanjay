import 'server-only'
import { refresh } from 'next/cache'
import type { z } from 'zod'
import { isDemoMode } from '@/demo/demo-mode'
import { requireUser } from '@/data/current-user'
import { createSupabaseServer, type Supabase } from '@/data/supabase-server'
import { toActionError, type ActionFailure, type ActionResult } from './action-result'

type Reply<T> = { data: T; error: null } | { data: unknown; error: ActionFailure }

/** Every write goes through here: session, validation, then the current page re-reads its data. */
export async function runAction<Schema extends z.ZodType, T>(
  schema: Schema,
  input: unknown,
  write: (db: Supabase, data: z.output<Schema>) => PromiseLike<Reply<T>>,
): Promise<ActionResult<T>> {
  if (!isDemoMode) await requireUser()

  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  if (isDemoMode) return { ok: false, error: 'Modo demonstração: nada é salvo.' }

  const { data, error } = await write(await createSupabaseServer(), parsed.data)
  if (error) return { ok: false, error: toActionError(error) }

  refresh()
  return { ok: true, data: data as T }
}
