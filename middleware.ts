// Protege as rotas autenticadas da aplicação. Roda antes de qualquer
// Server Component ou Route Handler nas rotas listadas em `matcher`.
//
// Regra de ouro: usar sempre supabase.auth.getUser(), nunca getSession().
// getSession() lê o cookie sem validar contra o servidor de auth — um
// cookie adulterado passaria. getUser() sempre revalida o token com o
// Supabase Auth antes de confiar nele.

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request: { headers: request.headers } })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    const loginUrl = new URL('/', request.url)
    return NextResponse.redirect(loginUrl)
  }

  return response
}

// Só roda nas rotas que exigem login. A página pública de signup e a
// home (login) ficam fora do matcher de propósito.
export const config = {
  matcher: ['/dashboard/:path*', '/clientes/:path*', '/configuracoes/:path*'],
}
