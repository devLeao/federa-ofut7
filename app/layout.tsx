import type { Metadata } from 'next'
import { Barlow, Barlow_Condensed, Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider' 
// Importando o SmoothScroll da pasta de components conforme sua estrutura
import SmoothScroll from '@/components/SmoothScroll' 

const inter = Inter({ subsets: ['latin'] })
// Fontes das telas do sistema (área do clube, painel, inscrição)
const barlow = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-barlow' })
const barlowCondensed = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-barlow-condensed' })

export const metadata: Metadata = {
  title: 'FEM7SOC - Federação Mineira',
  description: 'Sistema Oficial da Federação Mineira de Futebol Society',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${inter.className} ${barlow.variable} ${barlowCondensed.variable}`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {/* O SmoothScroll envolve o children para aplicar o efeito em todas as páginas */}
          <SmoothScroll>
            {children}
          </SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  )
}