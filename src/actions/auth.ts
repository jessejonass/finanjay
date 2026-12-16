'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { MEMBER_COOKIE } from '@/data/current-user'
import { createSupabaseServer } from '@/data/supabase-server'

const YEAR_IN_SECONDS = 365 * 24 * 60 * 60

const credentials = z.object({ email: z.email(), password: z.string().min(1) })

export type SignInState = { error: string | null; email: string }

export async function signIn(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get('email') ?? '').trim()
  const failure = { error: 'Email ou senha inválidos.', email }

  const parsed = credentials.safeParse({ email, password: formData.get('password') })
  if (!parsed.success) return failure

  const supabase = await createSupabaseServer()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error?.status === 429) return { error: 'Muitas tentativas. Espere um minuto e tente de novo.', email }
  if (error) return failure

  ;(await cookies()).set(MEMBER_COOKIE, '1', { httpOnly: true, sameSite: 'lax', maxAge: YEAR_IN_SECONDS })
  redirect('/')
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServer()
  // Only this browser, so leaving on the computer keeps the phone signed in.
  await supabase.auth.signOut({ scope: 'local' })
  ;(await cookies()).delete(MEMBER_COOKIE)
  redirect('/login')
}
