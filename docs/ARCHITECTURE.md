# Arquitetura de Multi-Tenancy

> Este documento descreve, em versão simplificada, o padrão de isolamento
> entre empresas (tenants) usado no AssistControl. O código deste
> repositório é um showcase — versões reescritas e reduzidas dos mesmos
> padrões usados em produção, sem dados, chaves ou segredos reais.

## Modelo

Uma única base de dados Postgres (Supabase) atende todas as empresas
(tenants). Cada empresa é uma linha em `lojas`. Cada usuário autenticado
tem um `perfis_usuario` associado a exatamente uma `loja_id`. Toda tabela
de dados do domínio carrega sua própria coluna `loja_id`.

O isolamento **não depende de nenhuma tabela ou rota filtrar manualmente
por loja** — ele é garantido no banco, via Row Level Security (RLS). Uma
query mal escrita ou uma rota nova esquecida de filtro ainda assim não
vaza dados entre empresas, porque o Postgres aplica a policy antes de
devolver qualquer linha.

## Fluxo: request → middleware → RLS

```mermaid
sequenceDiagram
    participant U as Usuário
    participant M as Middleware
    participant S as Server Component / Route Handler
    participant P as Postgres (RLS)

    U->>M: Request (com cookie de sessão)
    M->>M: supabase.auth.getUser()
    alt sem usuário válido
        M-->>U: redirect para /
    else usuário válido
        M->>S: request segue (cookie revalidado)
        S->>P: query via client com JWT do usuário
        P->>P: policy avalia loja_id = current_loja_id()
        P-->>S: só as linhas da loja do usuário
        S-->>U: resposta renderizada
    end
```

Pontos-chave desse fluxo:

- O middleware só decide **se existe um usuário válido** (via `getUser()`,
  que revalida o token — nunca `getSession()`, que confia no cookie sem
  checar). Ele não sabe nada sobre `loja_id` nem sobre permissões de role.
- Cada Server Component / Route Handler cria seu próprio client Supabase
  com a chave anônima + o JWT do usuário da request. Toda query desse
  client passa pelas policies de RLS.
- `current_loja_id()` é uma função `SECURITY DEFINER` que resolve a loja
  do usuário autenticado a partir de `perfis_usuario`, para não repetir a
  mesma subquery em toda policy.

## Rotas que usam service role

Algumas operações (ex.: criar um usuário no Supabase Auth) exigem o
client de **service role**, que ignora RLS por completo. Nesses casos o
isolamento entre tenants deixa de ser automático e passa a ser
responsabilidade explícita do código da rota: toda leitura e escrita
precisa filtrar manualmente por `loja_id = <loja do usuário autenticado
que fez a chamada>`, validando o alvo antes de mexer nele. O exemplo em
`app/api/clientes/[id]/route.ts` mostra esse padrão.

## Bootstrap de um novo tenant

A criação de uma empresa nova acontece via RPC `criar_empresa`
(`SECURITY DEFINER`), chamada pela página pública de signup logo após o
`supabase.auth.signUp()`. A função roda numa única transação: cria a
`loja` e promove o usuário recém-criado a `admin` dela. É a única forma
de inserir em `lojas` — não existe policy de INSERT nessa tabela para
usuários comuns, de propósito.

## Resumo das camadas de defesa

| Camada | Responsabilidade |
|---|---|
| Middleware | Existe um usuário autenticado? Se não, redireciona. |
| Server Component / Route Handler | Busca o profile (role, loja_id) do usuário; decide se a ação é permitida para aquele role. |
| RLS (Postgres) | Garante que nenhuma query, mesmo mal escrita, retorna ou altera linhas de outra loja — última linha de defesa. |
| Filtro manual (só quando service role é necessário) | Repõe a garantia do RLS explicitamente no código, já que o service role a ignora. |
