'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createSupabaseServer } from '@/data/supabase-server'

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

  redirect('/')
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServer()
  await supabase.auth.signOut()
  redirect('/login')
}
