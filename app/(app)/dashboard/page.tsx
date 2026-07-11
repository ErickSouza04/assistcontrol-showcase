// Exemplo de Server Component autenticado: busca dados direto no
// servidor, sem passar por uma API route. A query em `registros` só
// retorna as linhas da loja do usuário porque a policy de RLS
// "registros_select_own_loja" filtra por current_loja_id() no banco —
// este código nem precisa saber qual é o loja_id.

import { createClient } from '@/lib/supabase/server'
import StatCard from '@/components/StatCard'

export default async function DashboardPage() {
  const supabase = createClient()

  const { count: totalAberto } = await supabase
    .from('registros')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'aberto')

  const { count: totalConcluido } = await supabase
    .from('registros')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'concluido')

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard title="Em aberto" value={totalAberto ?? 0} />
        <StatCard title="Concluídos" value={totalConcluido ?? 0} />
      </div>
    </div>
  )
}
