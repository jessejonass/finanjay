'use client'

import { useActionState } from 'react'
import { signIn } from '@/actions/auth'
import { buttonStyles, inputStyles } from '@/components/button'

export function LoginForm({ notice }: { notice: string | null }) {
  const [state, action, isPending] = useActionState(signIn, { error: null, email: '' })
  const message = state.error ?? notice

  return (
    <form action={action} className="grid gap-4">
      {message && (
        <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3">
          {message}
        </p>
      )}
      <label className="grid gap-1.5">
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email} className={inputStyles} />
      </label>
      <label className="grid gap-1.5">
        Senha
        <input name="password" type="password" autoComplete="current-password" required className={inputStyles} />
      </label>
      <button disabled={isPending} className={buttonStyles.primary}>
        {isPending ? 'Entrando...' : 'Entrar'}
      </button>
    </form>
  )
}
