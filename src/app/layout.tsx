import type { Metadata } from 'next'
import { Rubik } from 'next/font/google'
import './globals.css'

const rubik = Rubik({ variable: '--font-rubik', subsets: ['latin'] })

export const metadata: Metadata = {
  title: { default: 'Finanjay', template: '%s | Finanjay' },
  description: 'Controle mensal de faturas, pessoas e recebimentos.',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${rubik.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  )
}
