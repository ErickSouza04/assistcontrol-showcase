// Client Supabase para uso em Server Components, Route Handlers e Server Actions.
// Lê/escreve a sessão via cookies do Next.js. Cada chamada cria uma nova
// instância porque o cookie store é por-request no App Router.
//
// Importante: este client roda com a chave anônima + JWT do usuário logado,
// então toda query que ele faz passa pelas policies de RLS do Postgres — é
// o RLS, não este arquivo, que garante o isolamento entre tenants.

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createClient() {
  const cookieStore = cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Chamado a partir de um Server Component (não pode escrever cookies).
            // Seguro ignorar aqui: o middleware já cuida de renovar a sessão.
          }
        },
      },
    }
  )
}
