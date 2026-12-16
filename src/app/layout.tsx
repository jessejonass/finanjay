import type { Metadata } from 'next'
import { Rubik } from 'next/font/google'
import { cookies } from 'next/headers'
import { parseTheme, THEME_COOKIE } from '@/features/theme/theme'
import './globals.css'

const rubik = Rubik({ variable: '--font-rubik', subsets: ['latin'] })

const TITLE = 'Finanjay'
const DESCRIPTION = 'Controle mensal de faturas, pessoas e recebimentos.'

export const metadata: Metadata = {
  title: { default: TITLE, template: `%s | ${TITLE}` },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: TITLE, locale: 'pt_BR', type: 'website' },
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value)

  return (
    <html lang="pt-BR" data-theme={theme} className={`${rubik.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  )
}
