import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isSupabaseConfigured } from '@/data/supabase-config'
import { LoginForm } from '@/features/auth/LoginForm'

export const metadata: Metadata = { title: 'Entrar' }

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  if (!isSupabaseConfigured) redirect('/')
  const { expired } = await searchParams

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-sheet p-7">
        <h1 className="mb-6 text-2xl font-semibold">Finanjay</h1>
        <LoginForm notice={expired ? 'Sua sessão expirou. Entre de novo.' : null} />
        {!expired && (
          <Link href="/" className="mt-3 inline-flex min-h-11 items-center underline">
            Ver demonstração
          </Link>
        )}
      </div>
    </main>
  )
}
