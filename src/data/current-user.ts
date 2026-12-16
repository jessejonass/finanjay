import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { isSupabaseConfigured } from './supabase-config'
import { createSupabaseServer } from './supabase-server'

/** Marks a browser that has signed in, so an expired session is not mistaken for a visitor. */
export const MEMBER_COOKIE = 'member'

/**
 * Visitors get the fictional account and never reach the database.
 * Verifies the session token, not just the presence of a cookie.
 */
export const isVisitor = cache(async (): Promise<boolean> => {
  if (!isSupabaseConfigured) return true

  const supabase = await createSupabaseServer()
  const { data } = await supabase.auth.getClaims()
  if (data) return false

  if ((await cookies()).has(MEMBER_COOKIE)) redirect('/login?expired=1')
  return true
})
