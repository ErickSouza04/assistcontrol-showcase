// Página pública de signup — único ponto de entrada para criar um novo
// tenant. Cria o usuário no Supabase Auth e, em seguida, chama a RPC
// `criar_empresa` (SECURITY DEFINER), que cria a loja e promove este
// usuário a admin dela numa única transação.

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function CadastroPage() {
  const [nomeLoja, setNomeLoja] = useState('')
  const [nomeAdmin, setNomeAdmin] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()

    const { error: signUpError } = await supabase.auth.signUp({ email, password })
    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    const { error: rpcError } = await supabase.rpc('criar_empresa', {
      p_nome_loja: nomeLoja,
      p_nome_admin: nomeAdmin,
    })

    if (rpcError) {
      setError('Conta criada, mas houve um erro ao criar a empresa: ' + rpcError.message)
      setLoading(false)
      return
    }

    window.location.href = '/dashboard'
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <h1 className="text-xl font-bold text-slate-800 mb-1">Criar empresa</h1>
        <p className="text-sm text-slate-500 mb-6">Comece a usar em menos de um minuto</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="nomeLoja" className="block text-sm font-medium text-slate-700 mb-1">
              Nome da empresa
            </label>
            <input
              id="nomeLoja"
              type="text"
              required
              value={nomeLoja}
              onChange={(e) => setNomeLoja(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label htmlFor="nomeAdmin" className="block text-sm font-medium text-slate-700 mb-1">
              Seu nome
            </label>
            <input
              id="nomeAdmin"
              type="text"
              required
              value={nomeAdmin}
              onChange={(e) => setNomeAdmin(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 transition"
          >
            {loading ? 'Criando…' : 'Criar empresa'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Já tem conta?{' '}
          <Link href="/" className="font-semibold text-brand-600 hover:text-brand-700">
            Entrar
          </Link>
        </p>
      </div>
    </main>
  )
}
