import Link from 'next/link'
import { signOut } from '@/actions/auth'
import { requireUser } from '@/data/current-user'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  await requireUser()

  return (
    <>
      <header className="bg-people text-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
          <Link href="/" className="mr-auto text-lg font-semibold">
            Finanjay
          </Link>
          <nav className="flex gap-4 sm:gap-6">
            <Link href="/notes">Anotações</Link>
            <Link href="/settings">Cadastros</Link>
          </nav>
          <form action={signOut}>
            <button className="min-h-11">Sair</button>
          </form>
        </div>
      </header>
      {children}
    </>
  )
}
