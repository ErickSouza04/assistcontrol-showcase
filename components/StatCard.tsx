// Cartão de estatística reutilizável, usado no dashboard. Componente
// puramente de apresentação — não sabe nada sobre Supabase ou tenants.

export default function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <p className="text-sm font-medium text-slate-500 mb-2">{title}</p>
      <p className="text-2xl font-bold text-slate-800 tabular-nums">{value}</p>
    </div>
  )
}
