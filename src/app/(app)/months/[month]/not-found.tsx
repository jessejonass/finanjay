import Link from 'next/link'

export default function MonthNotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-4 text-2xl font-semibold">Este mês não existe.</h1>
      <Link href="/" className="underline">
        Ir para o mês mais recente
      </Link>
    </main>
  )
}
