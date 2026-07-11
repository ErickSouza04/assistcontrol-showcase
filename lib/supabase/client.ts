// Client Supabase para uso em Client Components ('use client').
// Mantém a sessão sincronizada via cookies no navegador. Assim como o
// client de servidor, roda com a chave anônima: o isolamento de dados
// entre tenants vem das policies de RLS, não desta chave.

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
