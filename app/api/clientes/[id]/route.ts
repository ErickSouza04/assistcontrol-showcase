// PATCH /api/clientes/:id — exemplo do padrão de validação de tenant em
// route handlers que usam o client de service role.
//
// Por que isso importa: o client de service role ignora RLS por
// completo. Se a query de update filtrar só por `id`, um admin da Loja A
// consegue editar um registro da Loja B bastando adivinhar/enumerar o
// UUID — o RLS não está lá para impedir porque este client não passa
// por RLS. A correção (aplicada aqui) é sempre validar e filtrar
// explicitamente por `loja_id` no código: uma vez para confirmar que o
// registro pertence à loja do usuário autenticado (404 genérico se não
// pertencer, para não revelar se o id existe em outra loja), e de novo
// como filtro da própria query de update, como segunda camada de defesa.

import { createClient as createServiceClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServerClient } from '@/lib/supabase/server'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const supabaseUser = createServerClient()

  // 1. Autentica com getUser() — nunca confie em um id vindo do body.
  const {
    data: { user },
  } = await supabaseUser.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  // 2. Carrega role + loja_id do usuário chamador (via client com RLS).
  const { data: profile } = await supabaseUser
    .from('perfis_usuario')
    .select('role, loja_id')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'admin') {
    return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
  }

  if (!profile.loja_id) {
    return NextResponse.json({ error: 'Usuário sem loja associada' }, { status: 400 })
  }

  const { nome, telefone } = await request.json()

  if (!nome) {
    return NextResponse.json({ error: 'Nome é obrigatório' }, { status: 400 })
  }

  // 3. Client de service role — necessário aqui só como exemplo de operação
  //    privilegiada; para um update simples de "clientes" o client de usuário
  //    (com RLS) já bastaria. Sempre que o service role for realmente
  //    necessário, os dois passos abaixo são obrigatórios.
  const supabaseAdmin = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  // 3a. Confirma que o registro pertence à loja do chamador ANTES de
  //     tocar nele. 404 genérico — não diferencia "não existe" de
  //     "existe em outra loja".
  const { data: alvo } = await supabaseAdmin
    .from('clientes')
    .select('id')
    .eq('id', params.id)
    .eq('loja_id', profile.loja_id)
    .single()

  if (!alvo) {
    return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 })
  }

  // 3b. O filtro por loja_id se repete aqui na própria query de update —
  //     mesmo já tendo confirmado o alvo acima. Isso fecha a janela de
  //     uma possível corrida (o registro ser movido de loja entre os
  //     dois passos) e documenta a invariante direto na query.
  const { error: updateError } = await supabaseAdmin
    .from('clientes')
    .update({ nome, telefone: telefone || null })
    .eq('id', params.id)
    .eq('loja_id', profile.loja_id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 400 })
  }

  return NextResponse.json({ success: true })
}
