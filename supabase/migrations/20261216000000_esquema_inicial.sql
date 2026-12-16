-- Em Dia: esquema inicial
-- Todas as tabelas têm RLS: cada usuário só lê e escreve as próprias linhas (user_id = auth.uid()).

-- ---------------------------------------------------------------------------
-- Perfil e configurações do plano (1 linha por usuário)
-- ---------------------------------------------------------------------------
create table public.perfil (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  nome text not null default '',
  inicio_plano date not null default '2027-01-04',
  meta_peso_kg numeric not null default 81,
  meta_peso_data date not null default '2027-03-14',
  refeicao_livre_inicio date not null default '2026-12-20',
  horario_corrida time not null default '06:30',
  meta_kcal int not null default 3000,
  meta_proteina_g int not null default 150,
  meta_agua_ml int not null default 3000,
  meta_sal_g int not null default 5,
  mapa_24h text not null default '125/85',
  mapa_acordado text not null default '127/88',
  mapa_dormindo text not null default '115/73'
);

-- ---------------------------------------------------------------------------
-- Pressão arterial
-- ---------------------------------------------------------------------------
create table public.pressao (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  medido_em timestamptz not null default now(),
  sistolica int not null check (sistolica between 50 and 300),
  diastolica int null check (diastolica between 30 and 200),
  aparelho text not null default 'nao_informado' check (aparelho in ('pulso', 'braco', 'nao_informado')),
  etiquetas text[] not null default '{}',
  observacao text
);
create index pressao_user_medido on public.pressao (user_id, medido_em desc);

-- ---------------------------------------------------------------------------
-- Peso e medidas
-- ---------------------------------------------------------------------------
create table public.medidas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  data date not null,
  peso_kg numeric,
  cintura_cm numeric,
  peito_cm numeric,
  braco_dir_cm numeric,
  braco_esq_cm numeric,
  coxa_dir_cm numeric,
  coxa_esq_cm numeric,
  panturrilha_cm numeric,
  quadril_cm numeric
);
create index medidas_user_data on public.medidas (user_id, data desc);

-- ---------------------------------------------------------------------------
-- Treino
-- ---------------------------------------------------------------------------
create table public.exercicios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  nome text not null,
  grupo text not null default '',
  equipamentos text[] not null default '{}',
  alternativas uuid[] not null default '{}'
);

-- Divisão fixa: dia_semana 1 = segunda ... 7 = domingo (ISO)
create table public.rotina (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  dia_semana int not null check (dia_semana between 1 and 7),
  nome_treino text not null,
  ordem int not null default 0,
  horario time not null default '18:30',
  ativo boolean not null default true
);

create table public.rotina_exercicios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  rotina_id uuid not null references public.rotina (id) on delete cascade,
  exercicio_id uuid not null references public.exercicios (id) on delete cascade,
  ordem int not null default 0,
  series int not null default 3,
  reps_min int not null default 8,
  reps_max int not null default 12
);

create table public.sessoes_treino (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  data date not null,
  -- segunda-feira da semana original do treino (evita sessões duplicadas na mesma semana)
  semana date not null,
  horario time not null default '18:30',
  rotina_id uuid not null references public.rotina (id) on delete cascade,
  status text not null default 'planejado' check (status in ('planejado', 'feito', 'movido', 'pulado')),
  movido_de date null,
  juntado_com uuid null references public.sessoes_treino (id) on delete set null,
  -- trocas de exercício nesta sessão: {"<exercicio_original>": "<alternativa>"}
  trocas jsonb not null default '{}'::jsonb,
  -- exercícios adicionados só nesta sessão
  extras uuid[] not null default '{}',
  inicio timestamptz,
  fim timestamptz,
  unique (user_id, rotina_id, semana)
);
create index sessoes_user_data on public.sessoes_treino (user_id, data);

create table public.series (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  sessao_id uuid not null references public.sessoes_treino (id) on delete cascade,
  exercicio_id uuid not null references public.exercicios (id) on delete cascade,
  numero int not null,
  carga_kg numeric,
  reps int,
  feita boolean not null default false,
  unique (sessao_id, exercicio_id, numero)
);
create index series_user_exercicio on public.series (user_id, exercicio_id);

create table public.esteira (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  sessao_id uuid not null unique references public.sessoes_treino (id) on delete cascade,
  minutos numeric,
  velocidade_kmh numeric,
  inclinacao_pct numeric,
  tipo text not null default 'caminhada' check (tipo in ('caminhada', 'alternado', 'trote')),
  feita boolean not null default false
);

create table public.corridas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  data date not null,
  semana_plano int check (semana_plano between 1 and 12),
  minutos_correndo numeric,
  distancia_km numeric,
  observacao text
);

-- ---------------------------------------------------------------------------
-- Dieta
-- ---------------------------------------------------------------------------
create table public.dieta_opcoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  refeicao text not null,
  horario time not null,
  opcao text not null check (opcao in ('A', 'B', 'C')),
  itens text[] not null default '{}',
  kcal int,
  proteina_g int,
  unique (user_id, refeicao, opcao)
);

create table public.dieta_escolhas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  data date not null,
  refeicao text not null,
  opcao text not null check (opcao in ('A', 'B', 'C')),
  unique (user_id, data, refeicao)
);

create table public.agua (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  data date not null,
  ml int not null check (ml between -5000 and 5000)
);
create index agua_user_data on public.agua (user_id, data);

-- ---------------------------------------------------------------------------
-- Plano
-- ---------------------------------------------------------------------------
create table public.checklist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  mes int not null check (mes between 1 and 3),
  texto text not null,
  feito boolean not null default false,
  ordem int not null default 0
);

-- ---------------------------------------------------------------------------
-- RLS: liga em todas as tabelas e cria as 4 políticas (select, insert, update, delete)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'perfil', 'pressao', 'medidas', 'exercicios', 'rotina', 'rotina_exercicios',
    'sessoes_treino', 'series', 'esteira', 'corridas', 'dieta_opcoes',
    'dieta_escolhas', 'agua', 'checklist'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy "%1$s: ler as proprias" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: inserir as proprias" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: alterar as proprias" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: apagar as proprias" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
    -- O papel anônimo não acessa nada.
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- Chaves estrangeiras entre tabelas do usuário: garante que ninguém aponte para linhas de outra pessoa.
create or replace function public.checar_dono() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_table_name = 'rotina_exercicios' then
    if not exists (select 1 from public.rotina r where r.id = new.rotina_id and r.user_id = new.user_id)
       or not exists (select 1 from public.exercicios e where e.id = new.exercicio_id and e.user_id = new.user_id) then
      raise exception 'Referência inválida';
    end if;
  elsif tg_table_name = 'sessoes_treino' then
    if not exists (select 1 from public.rotina r where r.id = new.rotina_id and r.user_id = new.user_id) then
      raise exception 'Referência inválida';
    end if;
  elsif tg_table_name = 'series' then
    if not exists (select 1 from public.sessoes_treino s where s.id = new.sessao_id and s.user_id = new.user_id)
       or not exists (select 1 from public.exercicios e where e.id = new.exercicio_id and e.user_id = new.user_id) then
      raise exception 'Referência inválida';
    end if;
  elsif tg_table_name = 'esteira' then
    if not exists (select 1 from public.sessoes_treino s where s.id = new.sessao_id and s.user_id = new.user_id) then
      raise exception 'Referência inválida';
    end if;
  end if;
  return new;
end $$;

create trigger checar_dono before insert or update on public.rotina_exercicios for each row execute function public.checar_dono();
create trigger checar_dono before insert or update on public.sessoes_treino for each row execute function public.checar_dono();
create trigger checar_dono before insert or update on public.series for each row execute function public.checar_dono();
create trigger checar_dono before insert or update on public.esteira for each row execute function public.checar_dono();
