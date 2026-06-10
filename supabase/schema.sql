-- ============================================================================
-- Estrutura do banco de dados (Supabase / PostgreSQL)
-- Cole este conteúdo em: Supabase -> SQL Editor -> New query -> Run
-- ============================================================================

create table if not exists public.cadastros (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),

  -- Dados do evento
  tipo_registro text not null default 'Formação',   -- 'Formação' ou 'Informe'
  tema text,                                          -- tema/assunto da formação ou informe
  data_evento date,                                   -- data em que ocorreu

  -- Dados do participante (modelo da tabela da SRE)
  escola text not null,                               -- usado para separar os downloads
  funcao text,                                        -- Professor, Coordenador, Técnico etc.
  nome text not null,
  email text,
  componente_area text,                               -- Componente / Área
  series_anos text,                                   -- Séries / Anos
  turmas text,                                        -- Turmas

  -- Habilidades
  habilidades_bncc jsonb not null default '[]'::jsonb,        -- CHS (selecionadas) + manuais de outras áreas
  habilidades_computacao jsonb not null default '[]'::jsonb,  -- Computação (selecionadas)
  habilidades_bncc_texto text,                                -- texto livre (outras áreas)

  observacoes text
);

-- Índice para acelerar a separação por escola
create index if not exists idx_cadastros_escola on public.cadastros (escola);
create index if not exists idx_cadastros_criado_em on public.cadastros (criado_em);

-- ----------------------------------------------------------------------------
-- Segurança em nível de linha (RLS)
-- Mantemos o RLS ATIVADO e SEM políticas públicas. Todo o acesso é feito
-- pelo servidor (rotas de API) usando a Service Role Key, que ignora o RLS.
-- Assim, ninguém consegue ler/escrever diretamente com a chave pública.
-- ----------------------------------------------------------------------------
alter table public.cadastros enable row level security;
