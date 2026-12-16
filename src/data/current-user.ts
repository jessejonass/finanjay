import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { createSupabaseServer } from './supabase-server'

/** Verifies the session token, not just the presence of a cookie. */
export const requireUser = cache(async (): Promise<{ id: string }> => {
  const supabase = await createSupabaseServer()
  const { data } = await supabase.auth.getClaims()
  if (!data) redirect('/login?expired=1')
  return { id: data.claims.sub }
})
