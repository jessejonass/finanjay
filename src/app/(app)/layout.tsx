import Link from 'next/link'
import { signOut } from '@/actions/auth'
import { isVisitor } from '@/data/current-user'
import { isSupabaseConfigured } from '@/data/supabase-config'
import { ThemeButton } from '@/features/theme/ThemeButton'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const isDemo = await isVisitor()

  return (
    <>
      <header className="bg-header text-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Link href="/" className="mr-auto text-lg font-semibold">
            Finanjay
          </Link>
          <nav className="flex gap-3 sm:gap-6">
            <Link href="/notes">Anotações</Link>
            <Link href="/settings">Cadastros</Link>
          </nav>
          <ThemeButton />
          {isDemo && isSupabaseConfigured && <Link href="/login">Entrar</Link>}
          {!isDemo && (
            <form action={signOut}>
              <button className="min-h-11">Sair</button>
            </form>
          )}
        </div>
      </header>
      {isDemo && (
        <p className="bg-notice px-4 py-2 text-center text-sm text-balance">
          Demonstração com dados fictícios. Clique à vontade: nada é salvo.{' '}
          <a href="https://github.com/jessejonass/finanjay" className="inline-block py-1 font-medium underline">
            Ver código
          </a>
        </p>
      )}
      {children}
    </>
  )
}
