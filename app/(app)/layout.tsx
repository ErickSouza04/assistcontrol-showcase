// Layout da área autenticada. Server Component: busca o perfil do
// usuário uma vez aqui (via getUser(), nunca getSession()) e passa para
// o Header. A proteção da rota em si já foi feita pelo middleware; este
// layout só precisa dos dados do perfil para renderizar a navegação.

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Header from '@/components/Header'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  const { data: profile } = await supabase
    .from('perfis_usuario')
    .select('nome, role')
    .eq('id', user.id)
    .single()

  if (!profile) {
    redirect('/')
  }

  return (
    <div className="min-h-screen">
      <Header profile={profile} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  )
}
