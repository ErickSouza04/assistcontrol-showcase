// Header da área autenticada. Client Component porque precisa de estado
// (menu mobile) e de disparar o logout — mas nunca decide sozinho quem
// pode ver o quê: os links extras de admin são só UX, a autorização de
// verdade é sempre revalidada no servidor (route handler / RLS).

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Profile = {
  nome: string
  role: 'admin' | 'membro'
}

export default function Header({ profile }: { profile: Profile }) {
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/clientes', label: 'Clientes' },
    ...(profile.role === 'admin' ? [{ href: '/configuracoes', label: 'Configurações' }] : []),
  ]

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center h-16 gap-8">
        <span className="font-bold text-slate-800">AssistControl</span>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="text-sm text-slate-600">{profile.nome}</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-brand-100 text-brand-700">
            {profile.role === 'admin' ? 'Admin' : 'Membro'}
          </span>
          <button
            onClick={handleLogout}
            className="text-sm text-slate-500 hover:text-slate-700 transition px-2 py-1 rounded hover:bg-slate-100"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  )
}
