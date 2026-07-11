// Layout raiz. Só define o shell HTML e os estilos globais — não sabe
// nada sobre autenticação (isso é responsabilidade do middleware e de
// cada layout/página).

import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'AssistControl — Showcase',
  description: 'Showcase de arquitetura multi-tenant com Next.js e Supabase.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-slate-50 text-slate-800">{children}</body>
    </html>
  )
}
