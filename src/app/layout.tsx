import type { Metadata } from 'next'
import { Rubik } from 'next/font/google'
import { cookies } from 'next/headers'
import { parseTheme, THEME_COOKIE } from '@/features/theme/theme'
import './globals.css'

const rubik = Rubik({ variable: '--font-rubik', subsets: ['latin'] })

export const metadata: Metadata = {
  title: { default: 'Finanjay', template: '%s | Finanjay' },
  description: 'Controle mensal de faturas, pessoas e recebimentos.',
  robots: { index: false, follow: false },
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value)

  return (
    <html lang="pt-BR" data-theme={theme} className={`${rubik.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  )
}
