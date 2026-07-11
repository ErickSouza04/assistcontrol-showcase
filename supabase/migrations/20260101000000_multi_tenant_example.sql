-- =====================================================================
-- Migration exemplar de multi-tenancy.
--
-- Este é um exemplo simplificado e genérico do padrão usado no produto
-- real: isolamento entre empresas (tenants) via Row Level Security,
-- usando uma função auxiliar `current_loja_id()` para não repetir a
-- mesma subquery em cada policy.
--
-- Modelo: uma `loja` (tenant) tem vários `perfis_usuario` (um por
-- usuário de auth.users) e vários `registros` (qualquer tabela de
-- dados do domínio — pense em clientes, pedidos, ordens de serviço).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tabelas base
-- ---------------------------------------------------------------------

create table if not exists lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  created_at timestamptz not null default now()
);

create table if not exists perfis_usuario (
  id uuid primary key references auth.users (id) on delete cascade,
  loja_id uuid references lojas (id) on delete cascade,
  nome text not null default '',
  role text not null default 'membro' check (role in ('admin', 'membro')),
  created_at timestamptz not null default now()
);

create table if not exists registros (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references lojas (id) on delete cascade,
  titulo text not null,
  status text not null default 'aberto' check (status in ('aberto', 'concluido')),
  criado_por uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create index if not exists idx_perfis_usuario_loja_id on perfis_usuario (loja_id);
create index if not exists idx_registros_loja_id on registros (loja_id);

-- ---------------------------------------------------------------------
-- 2. current_loja_id() — resolve a loja do usuário autenticado na
--    sessão atual. SECURITY DEFINER para poder ler perfis_usuario
--    mesmo de dentro de uma policy de outra tabela (evita recursão de
--    RLS); STABLE porque o resultado não muda dentro da mesma
--    transação/query. search_path fixo é obrigatório em toda função
--    SECURITY DEFINER, para não ser sequestrada por um schema
--    malicioso no search_path da sessão.
-- ---------------------------------------------------------------------

create or replace function current_loja_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select loja_id
  from perfis_usuario
  where id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- 3. RLS: cada tabela só é visível/editável dentro da própria loja.
--    Padrão: toda policy filtra por `loja_id = current_loja_id()`.
-- ---------------------------------------------------------------------

alter table registros enable row level security;

create policy "registros_select_own_loja"
  on registros for select
  to authenticated
  using (loja_id = current_loja_id());

create policy "registros_update_own_loja"
  on registros for update
  to authenticated
  using (loja_id = current_loja_id())
  with check (loja_id = current_loja_id());

alter table perfis_usuario enable row level security;

create policy "perfis_usuario_self_select"
  on perfis_usuario for select
  to authenticated
  using (id = auth.uid());

-- ---------------------------------------------------------------------
-- 4. criar_empresa — bootstrap de um novo tenant a partir da página
--    pública de signup. SECURITY DEFINER porque o usuário recém-criado
--    ainda não tem `loja_id` (portanto current_loja_id() seria nulo) e
--    a criação de `lojas` não tem policy de INSERT para authenticated —
--    de propósito, para que a única porta de entrada seja esta função,
--    com uma transação atômica: cria a loja e já promove o usuário
--    chamador a admin dela.
-- ---------------------------------------------------------------------

create or replace function criar_empresa(p_nome_loja text, p_nome_admin text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loja_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if coalesce(trim(p_nome_loja), '') = '' then
    raise exception 'nome da loja é obrigatório';
  end if;

  insert into lojas (nome)
  values (p_nome_loja)
  returning id into v_loja_id;

  insert into perfis_usuario (id, loja_id, nome, role)
  values (auth.uid(), v_loja_id, coalesce(nullif(trim(p_nome_admin), ''), 'Admin'), 'admin')
  on conflict (id) do update
    set loja_id = excluded.loja_id,
        nome = excluded.nome,
        role = 'admin';

  return v_loja_id;
end;
$$;

-- Só usuários autenticados podem chamar a RPC (não anon).
revoke all on function criar_empresa(text, text) from public;
grant execute on function criar_empresa(text, text) to authenticated;
