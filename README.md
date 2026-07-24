# AssistControl · Architecture Showcase

SaaS multi-tenant para gestão de ordens de serviço em assistências técnicas de refrigeração e climatização.

Em produção desde junho/2026, com mais de 500 ordens de serviço reais processadas em ambiente comercial ativo. Não é um projeto de portfólio construído para demonstração — é um sistema carregando a operação diária de uma empresa real, com atendentes e técnicos usando todos os dias.

> ⚠️ Este repositório é um **showcase de arquitetura**. O código de produção do AssistControl é privado por se tratar de um produto comercial ativo. Os arquivos aqui são versões simplificadas e funcionais dos padrões reais utilizados — reescritos especificamente para demonstrar as decisões de arquitetura, sem dados ou configurações do ambiente de produção.

🇬🇧 English version (em breve)

## 🎯 Objetivo

Pequenas assistências técnicas de refrigeração operam com papel, WhatsApp e planilhas. O AssistControl centraliza o ciclo completo da ordem de serviço — abertura, atribuição de técnico, execução, faturamento e emissão de nota de serviço com garantia em PDF — em uma plataforma multi-tenant onde cada empresa (loja) tem seus dados completamente isolados.

## 🛠️ Tecnologias

| Camada    | Stack                                                                                     |
| --------- | ----------------------------------------------------------------------------------------- |
| Frontend  | Next.js 13.5 (App Router) · TypeScript · Tailwind CSS                                      |
| Backend   | Supabase (Auth · PostgreSQL · Row Level Security)                                          |
| PDF       | `@react-pdf/renderer` (renderização server-side) · entrega por signed URL (Supabase Storage) |
| Deploy    | Vercel                                                                                     |

## 🏗️ Arquitetura

### Multi-tenancy com Row Level Security

O isolamento entre tenants é garantido no banco de dados, não na aplicação:

- **14 políticas RLS em 6 tabelas** (em produção), todas ancoradas em `loja_id = current_loja_id()`
- A função `current_loja_id()` resolve o tenant a partir do JWT do usuário autenticado
- Mesmo que uma rota da aplicação tenha um bug, o Postgres bloqueia acesso cross-tenant

➡️ Veja o padrão completo em `supabase/migrations/` e a explicação detalhada em `docs/ARCHITECTURE.md`.

### Onboarding atômico

A criação de uma nova empresa (tenant + usuário admin + perfil) acontece em uma única RPC `SECURITY DEFINER` (`criar_empresa`), garantindo que nunca exista estado parcial — ou tudo é criado, ou nada é.

### Segurança em camadas

- Middleware do Next.js protegendo todas as rotas autenticadas
- `getUser()` no servidor (revalidação do token no Supabase Auth a cada request, em vez de confiar no cookie via `getSession()`)
- Validação de tenant em toda rota de mutação (PATCH/DELETE), além do RLS — veja o padrão em `app/api/clientes/[id]/`

## 📁 Estrutura deste repositório

Cada arquivo é um exemplo funcional do padrão usado em produção, com comentários explicando o papel de cada peça:

```
assistcontrol-showcase/
├── middleware.ts               # Proteção de rotas com getUser() (nunca getSession())
├── lib/
│   ├── supabase/               # Clients server/browser (@supabase/ssr)
│   └── pdf/                     # Componente da Nota de Serviço (@react-pdf/renderer)
├── app/
│   ├── page.tsx                # Login
│   ├── cadastro/               # Signup público — onboarding de novo tenant
│   ├── (app)/dashboard/        # Server Component autenticado, dados via RLS
│   ├── api/clientes/[id]/      # PATCH com validação dupla de tenant
│   └── api/os/[id]/pdf/        # Geração server-side da nota + entrega por signed URL
├── supabase/migrations/        # RLS + current_loja_id() + RPC criar_empresa
├── components/                 # Header, StatCard
└── docs/ARCHITECTURE.md        # Multi-tenancy explicado com diagrama Mermaid
```

## ✨ Funcionalidades (produto completo)

- **Ordens de serviço:** ciclo completo — abertura, status (aberta, agendada, na oficina, aguardando peça, finalizada, não autorizada), atribuição de técnico, histórico
- **Gestão de equipe:** atendentes e técnicos com perfis e permissões distintas
- **Materiais e financeiro por OS:** peças utilizadas, valor cobrado, método de pagamento, garantia e cálculo automático de margem ("sobra")
- **Nota de Serviço e Garantia em PDF:** documento profissional gerado server-side e entregue ao cliente final por link assinado (o cliente não tem conta no sistema)
- **Relatório financeiro:** faturamento, custo de peças, lucro líquido, quebra por método de pagamento e por técnico, com filtros de período
- **Signup público multi-tenant:** qualquer empresa cria sua conta e começa a operar isolada

## 🧗 Desafios técnicos resolvidos

**1. Isolamento multi-tenant real, verificado**
Implementar RLS é fácil; garantir que nenhuma rota vaze dados entre tenants é outra história. O isolamento foi validado ponta a ponta com um segundo tenant de teste, e uma auditoria de segurança encontrou e corrigiu: uma policy `USING(true)` que vazava perfis de usuário entre lojas, rotas PATCH que aceitavam IDs de outros tenants, e rotas (`/financeiro`, `/configuracoes`) fora da proteção do middleware. O padrão corrigido está demonstrado neste repositório.

**2. Geração e entrega de PDF em ambiente serverless, para um destinatário sem conta**
A Nota de Serviço precisa chegar ao cliente final — que não tem acesso ao sistema. Duas decisões de arquitetura:
- **Renderização com `@react-pdf/renderer`** dentro da própria API route, em vez de headless Chromium (Playwright/browserless). O alvo de deploy é Vercel Serverless, onde não há navegador para rodar — descartar a abordagem headless eliminou a dependência de um serviço externo de renderização.
- **Entrega por signed URL:** o PDF é gravado em um bucket privado do Supabase Storage (`<loja_id>/os-<numero>.pdf`) e o cliente recebe um link assinado, com validade atrelada à garantia — nunca o link autenticado do app. O envio final vai por WhatsApp.

**3. `getSession()` → `getUser()`**
`getSession()` confia no cookie local sem revalidar o token — um token revogado continuaria "válido". Migração completa para `getUser()` no servidor, revalidando contra o Supabase Auth a cada request.

**4. Desenvolvimento 100% mobile**
Todo o sistema foi construído sem computador — iPhone, Claude Code e o SQL Editor do Supabase. Sem terminal local, sem CLI. Cada decisão de tooling e workflow foi adaptada a essa restrição.

## 👤 Autor

**Erick Henrique Souza Silva** · GitHub · LinkedIn

9 anos de experiência comercial B2B no setor de refrigeração — o AssistControl nasceu da vivência direta do problema que resolve.

Interessado em ver mais detalhes da implementação? Fico feliz em fazer um walkthrough do código de produção em conversa.

## 📄 Licença

Código disponibilizado para fins de avaliação e portfólio. Todos os direitos reservados.
