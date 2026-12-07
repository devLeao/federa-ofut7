-- =====================================================================
-- CLUBES, INSCRIÇÕES, DOCUMENTOS E TRANSFERÊNCIAS - FEM7SOC
-- Rodar DEPOIS do 01 e do 02: Dashboard > SQL Editor > New query
-- Pode rodar mais de uma vez sem quebrar nada.
--
-- Fluxo:
--  1) O admin (Gonzaga) cria o clube e o acesso do representante.
--  2) O representante completa os dados do clube e inscreve os atletas:
--     cadastrando ele mesmo ou mandando o link de inscrição do clube.
--  3) Com as inscrições prontas, o representante gera o DOCUMENTO
--     (lista de atletas vinculados). Nessa hora cada atleta recebe o
--     registro na federação e a carteirinha fica disponível.
--  4) Atleta de outro clube só entra por TRANSFERÊNCIA: o clube novo
--     pede, paga a taxa via Pix, envia o comprovante e o admin aprova.
-- =====================================================================

-- ---------------------------------------------------------------------
-- PAPÉIS: além de admin e árbitro, agora existem
--   clube    -> representante de um clube
--   consulta -> pessoa autorizada pelo admin a VER os dados (só leitura)
-- ---------------------------------------------------------------------
alter table public.perfis drop constraint if exists perfis_role_check;
alter table public.perfis
  add constraint perfis_role_check check (role in ('admin', 'arbitro', 'clube', 'consulta'));

-- Admin ou consulta: pode ver dados completos (RG, CPF, comprovantes)
create or replace function public.pode_ver_dados()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.meu_role() in ('admin', 'consulta'), false)
$$;

revoke all on function public.pode_ver_dados() from public;
grant execute on function public.pode_ver_dados() to authenticated;

-- ---------------------------------------------------------------------
-- CLUBES
-- ---------------------------------------------------------------------
create table if not exists public.clubes (
  id                   uuid primary key default gen_random_uuid(),
  nome                 text not null check (char_length(trim(nome)) >= 2),
  slug                 text not null unique,
  cidade               text,
  escudo_url           text,
  responsavel_nome     text,
  responsavel_cpf      char(11) check (responsavel_cpf is null or responsavel_cpf ~ '^[0-9]{11}$'),
  responsavel_telefone text,
  responsavel_email    text,
  user_id              uuid unique references auth.users(id) on delete set null,
  convite_token        uuid not null unique default gen_random_uuid(),
  convite_ativo        boolean not null default true,
  ativo                boolean not null default true,
  created_at           timestamptz not null default now()
);

alter table public.clubes enable row level security;

-- Clube do usuário logado (null se não é representante ativo)
create or replace function public.meu_clube_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select c.id
  from public.clubes c
  join public.perfis p on p.id = c.user_id
  where c.user_id = auth.uid() and c.ativo and p.ativo and p.role = 'clube'
$$;

revoke all on function public.meu_clube_id() from public;
grant execute on function public.meu_clube_id() to authenticated;

drop policy if exists "clubes_select" on public.clubes;
create policy "clubes_select"
  on public.clubes for select
  to authenticated
  using (public.pode_ver_dados() or id = public.meu_clube_id());

-- Admin edita qualquer coisa (ativar/desativar, nome, etc.)
drop policy if exists "clubes_update_admin" on public.clubes;
create policy "clubes_update_admin"
  on public.clubes for update
  to authenticated
  using (public.meu_role() = 'admin')
  with check (public.meu_role() = 'admin');

-- O representante edita só os dados do próprio clube, por esta função
-- (assim ele não consegue mexer em user_id, ativo, slug...)
create or replace function public.atualizar_meu_clube(
  p_nome text,
  p_cidade text,
  p_escudo_url text,
  p_responsavel_nome text,
  p_responsavel_cpf text,
  p_responsavel_telefone text,
  p_responsavel_email text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
  v_cpf text := nullif(regexp_replace(coalesce(p_responsavel_cpf, ''), '\D', '', 'g'), '');
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;
  if char_length(trim(coalesce(p_nome, ''))) < 2 then raise exception 'NOME_INVALIDO'; end if;
  if v_cpf is not null and v_cpf !~ '^[0-9]{11}$' then raise exception 'CPF_INVALIDO'; end if;

  update public.clubes set
    nome = trim(p_nome),
    cidade = nullif(trim(coalesce(p_cidade, '')), ''),
    escudo_url = nullif(trim(coalesce(p_escudo_url, '')), ''),
    responsavel_nome = nullif(trim(coalesce(p_responsavel_nome, '')), ''),
    responsavel_cpf = v_cpf,
    responsavel_telefone = nullif(trim(coalesce(p_responsavel_telefone, '')), ''),
    responsavel_email = nullif(lower(trim(coalesce(p_responsavel_email, ''))), '')
  where id = v_clube;
end;
$$;

revoke all on function public.atualizar_meu_clube(text, text, text, text, text, text, text) from public;
grant execute on function public.atualizar_meu_clube(text, text, text, text, text, text, text) to authenticated;

-- Liga/desliga o link de inscrição ou gera um link novo (o antigo para de funcionar)
create or replace function public.configurar_convite(p_ativo boolean, p_novo_link boolean default false)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
  v_token uuid;
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;

  update public.clubes set
    convite_ativo = p_ativo,
    convite_token = case when p_novo_link then gen_random_uuid() else convite_token end
  where id = v_clube
  returning convite_token into v_token;

  return v_token;
end;
$$;

revoke all on function public.configurar_convite(boolean, boolean) from public;
grant execute on function public.configurar_convite(boolean, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- ATLETAS: agora vinculados a um clube
-- ---------------------------------------------------------------------
alter table public.atletas add column if not exists clube_id uuid references public.clubes(id) on delete set null;
alter table public.atletas add column if not exists telefone text;
create index if not exists atletas_clube_idx on public.atletas(clube_id);

-- Dados completos: admin/consulta veem todos; o clube vê os próprios
drop policy if exists "atletas_select_admin" on public.atletas;
drop policy if exists "atletas_select" on public.atletas;
create policy "atletas_select"
  on public.atletas for select
  to authenticated
  using (public.pode_ver_dados() or (clube_id is not null and clube_id = public.meu_clube_id()));

-- O cadastro público avulso foi substituído pelo fluxo dos clubes
revoke execute on function public.cadastrar_atleta(text, text, text, date, text) from anon, authenticated;

-- ---------------------------------------------------------------------
-- INSCRIÇÕES (pré-cadastro, ainda sem registro na federação)
-- ---------------------------------------------------------------------
create table if not exists public.inscricoes (
  id              uuid primary key default gen_random_uuid(),
  clube_id        uuid not null references public.clubes(id) on delete cascade,
  nome            text not null check (char_length(trim(nome)) >= 3),
  rg              text not null,
  cpf             char(11) not null check (cpf ~ '^[0-9]{11}$'),
  data_nascimento date not null,
  foto_url        text not null,
  telefone        text,
  origem          text not null check (origem in ('clube', 'link')),
  created_at      timestamptz not null default now(),
  unique (clube_id, cpf)
);

alter table public.inscricoes enable row level security;

drop policy if exists "inscricoes_select" on public.inscricoes;
create policy "inscricoes_select"
  on public.inscricoes for select
  to authenticated
  using (public.pode_ver_dados() or clube_id = public.meu_clube_id());

drop policy if exists "inscricoes_delete" on public.inscricoes;
create policy "inscricoes_delete"
  on public.inscricoes for delete
  to authenticated
  using (public.meu_role() = 'admin' or clube_id = public.meu_clube_id());

-- Regra única para as duas formas de inscrição (clube ou link)
create or replace function public._salvar_inscricao(
  p_clube uuid,
  p_nome text,
  p_rg text,
  p_cpf text,
  p_data_nascimento date,
  p_foto_url text,
  p_telefone text,
  p_origem text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  v_atleta_clube uuid;
  v_existe boolean;
begin
  if v_cpf !~ '^[0-9]{11}$' then raise exception 'CPF_INVALIDO'; end if;
  if char_length(trim(coalesce(p_nome, ''))) < 3 then raise exception 'NOME_INVALIDO'; end if;
  if char_length(trim(coalesce(p_rg, ''))) < 4 then raise exception 'RG_INVALIDO'; end if;
  if p_data_nascimento is null or p_data_nascimento > current_date then raise exception 'DATA_INVALIDA'; end if;
  if coalesce(p_foto_url, '') = '' then raise exception 'FOTO_OBRIGATORIA'; end if;

  select true, clube_id into v_existe, v_atleta_clube from public.atletas where cpf = v_cpf;
  if v_existe and v_atleta_clube = p_clube then raise exception 'JA_REGISTRADO_NESTE_CLUBE'; end if;
  if v_existe and v_atleta_clube is not null then raise exception 'REGISTRADO_EM_OUTRO_CLUBE'; end if;

  insert into public.inscricoes (clube_id, nome, rg, cpf, data_nascimento, foto_url, telefone, origem)
  values (p_clube, trim(p_nome), upper(trim(p_rg)), v_cpf, p_data_nascimento, p_foto_url,
          nullif(trim(coalesce(p_telefone, '')), ''), p_origem)
  on conflict (clube_id, cpf) do update set
    nome = excluded.nome,
    rg = excluded.rg,
    data_nascimento = excluded.data_nascimento,
    foto_url = excluded.foto_url,
    telefone = excluded.telefone,
    origem = excluded.origem,
    created_at = now();
end;
$$;

revoke all on function public._salvar_inscricao(uuid, text, text, text, date, text, text, text) from public;

-- Representante cadastra o atleta direto
create or replace function public.adicionar_inscricao(
  p_nome text,
  p_rg text,
  p_cpf text,
  p_data_nascimento date,
  p_foto_url text,
  p_telefone text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;
  perform public._salvar_inscricao(v_clube, p_nome, p_rg, p_cpf, p_data_nascimento, p_foto_url, p_telefone, 'clube');
end;
$$;

revoke all on function public.adicionar_inscricao(text, text, text, date, text, text) from public;
grant execute on function public.adicionar_inscricao(text, text, text, date, text, text) to authenticated;

-- Dados do clube mostrados na página do link (sem nada sensível)
create or replace function public.clube_por_convite(p_token uuid)
returns table (nome text, cidade text, escudo_url text)
language sql
stable
security definer
set search_path = public
as $$
  select nome, cidade, escudo_url
  from public.clubes
  where convite_token = p_token and convite_ativo and ativo
$$;

revoke all on function public.clube_por_convite(uuid) from public;
grant execute on function public.clube_por_convite(uuid) to anon, authenticated;

-- Atleta preenche pelo link que o clube mandou
create or replace function public.inscrever_por_link(
  p_token uuid,
  p_nome text,
  p_rg text,
  p_cpf text,
  p_data_nascimento date,
  p_foto_url text,
  p_telefone text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid;
begin
  select id into v_clube from public.clubes where convite_token = p_token and convite_ativo and ativo;
  if v_clube is null then raise exception 'LINK_INVALIDO'; end if;
  perform public._salvar_inscricao(v_clube, p_nome, p_rg, p_cpf, p_data_nascimento, p_foto_url, p_telefone, 'link');
end;
$$;

revoke all on function public.inscrever_por_link(uuid, text, text, text, date, text, text) from public;
grant execute on function public.inscrever_por_link(uuid, text, text, text, date, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- DOCUMENTOS (lista de atletas vinculados ao clube)
-- ---------------------------------------------------------------------
create table if not exists public.listas (
  id         uuid primary key default gen_random_uuid(),
  numero     bigint generated always as identity unique,
  clube_id   uuid not null references public.clubes(id) on delete cascade,
  criada_por uuid references auth.users(id) on delete set null default auth.uid(),
  total      integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.lista_atletas (
  lista_id  uuid not null references public.listas(id) on delete cascade,
  atleta_id uuid not null references public.atletas(id) on delete cascade,
  primary key (lista_id, atleta_id)
);

alter table public.listas enable row level security;
alter table public.lista_atletas enable row level security;

drop policy if exists "listas_select" on public.listas;
create policy "listas_select"
  on public.listas for select
  to authenticated
  using (public.pode_ver_dados() or clube_id = public.meu_clube_id());

drop policy if exists "lista_atletas_select" on public.lista_atletas;
create policy "lista_atletas_select"
  on public.lista_atletas for select
  to authenticated
  using (
    exists (
      select 1 from public.listas l
      where l.id = lista_id and (public.pode_ver_dados() or l.clube_id = public.meu_clube_id())
    )
  );

-- Gera o documento: registra na federação cada inscrição escolhida,
-- vincula ao clube e limpa a inscrição. Quem já é de outro clube fica
-- de fora (precisa de transferência) e volta na resposta.
create or replace function public.registrar_lista(p_inscricoes uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
  v_lista uuid;
  v_numero bigint;
  v_atleta uuid;
  v_atleta_clube uuid;
  v_total integer := 0;
  v_ignorados jsonb := '[]'::jsonb;
  i public.inscricoes%rowtype;
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;
  if coalesce(array_length(p_inscricoes, 1), 0) = 0 then raise exception 'LISTA_VAZIA'; end if;

  insert into public.listas (clube_id) values (v_clube) returning id, numero into v_lista, v_numero;

  for i in
    select * from public.inscricoes
    where id = any(p_inscricoes) and clube_id = v_clube
    order by nome
    for update
  loop
    v_atleta := null;
    v_atleta_clube := null;
    select id, clube_id into v_atleta, v_atleta_clube from public.atletas where cpf = i.cpf for update;

    if v_atleta is not null and v_atleta_clube is not null and v_atleta_clube <> v_clube then
      v_ignorados := v_ignorados || jsonb_build_object('nome', i.nome, 'motivo', 'REGISTRADO_EM_OUTRO_CLUBE');
      continue;
    end if;

    if v_atleta is null then
      insert into public.atletas (nome, rg, cpf, data_nascimento, foto_url, telefone, clube_id)
      values (i.nome, i.rg, i.cpf, i.data_nascimento, i.foto_url, i.telefone, v_clube)
      returning id into v_atleta;
    else
      -- Atleta antigo (cadastro avulso, sem clube) ou dados atualizados do próprio clube
      update public.atletas set
        nome = i.nome, rg = i.rg, data_nascimento = i.data_nascimento,
        foto_url = i.foto_url, telefone = coalesce(i.telefone, telefone), clube_id = v_clube
      where id = v_atleta;
    end if;

    insert into public.lista_atletas (lista_id, atleta_id) values (v_lista, v_atleta) on conflict do nothing;
    delete from public.inscricoes where id = i.id;
    v_total := v_total + 1;
  end loop;

  if v_total = 0 then
    delete from public.listas where id = v_lista;
    return jsonb_build_object('lista_id', null, 'numero', null, 'registrados', 0, 'ignorados', v_ignorados);
  end if;

  update public.listas set total = v_total where id = v_lista;
  return jsonb_build_object('lista_id', v_lista, 'numero', v_numero, 'registrados', v_total, 'ignorados', v_ignorados);
end;
$$;

revoke all on function public.registrar_lista(uuid[]) from public;
grant execute on function public.registrar_lista(uuid[]) to authenticated;

-- ---------------------------------------------------------------------
-- CONFIGURAÇÕES DA FEDERAÇÃO (taxa de transferência e Pix)
-- ---------------------------------------------------------------------
create table if not exists public.federacao_config (
  id                 integer primary key default 1 check (id = 1),
  taxa_transferencia numeric(10, 2) not null default 0 check (taxa_transferencia >= 0),
  chave_pix          text,
  favorecido_pix     text,
  updated_at         timestamptz not null default now()
);

insert into public.federacao_config (id) values (1) on conflict (id) do nothing;

alter table public.federacao_config enable row level security;

drop policy if exists "config_select" on public.federacao_config;
create policy "config_select"
  on public.federacao_config for select
  to authenticated
  using (true);

drop policy if exists "config_update_admin" on public.federacao_config;
create policy "config_update_admin"
  on public.federacao_config for update
  to authenticated
  using (public.meu_role() = 'admin')
  with check (public.meu_role() = 'admin');

-- ---------------------------------------------------------------------
-- TRANSFERÊNCIAS
-- aguardando_pagamento -> em_analise (comprovante enviado) -> aprovada | recusada
-- O clube que pediu pode cancelar enquanto não houver decisão.
-- ---------------------------------------------------------------------
create table if not exists public.transferencias (
  id               uuid primary key default gen_random_uuid(),
  atleta_id        uuid not null references public.atletas(id) on delete cascade,
  clube_origem_id  uuid references public.clubes(id) on delete set null,
  clube_destino_id uuid not null references public.clubes(id) on delete cascade,
  valor            numeric(10, 2) not null,
  status           text not null default 'aguardando_pagamento'
                   check (status in ('aguardando_pagamento', 'em_analise', 'aprovada', 'recusada', 'cancelada')),
  comprovante_path text,
  motivo           text,
  solicitado_por   uuid references auth.users(id) on delete set null default auth.uid(),
  decidido_por     uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  decidido_em      timestamptz
);

-- Só uma transferência em aberto por atleta
create unique index if not exists transferencias_uma_aberta
  on public.transferencias(atleta_id)
  where status in ('aguardando_pagamento', 'em_analise');

alter table public.transferencias enable row level security;
-- Leitura e escrita só pelas funções abaixo (sem policies de tabela)

-- Clube procura o atleta pelo CPF antes de pedir
create or replace function public.buscar_atleta_transferencia(p_cpf text)
returns table (nome text, registro integer, foto_url text, clube_nome text, mesmo_clube boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;
  return query
    select a.nome, a.registro, a.foto_url, c.nome, coalesce(a.clube_id = v_clube, false)
    from public.atletas a
    left join public.clubes c on c.id = a.clube_id
    where a.cpf = regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
end;
$$;

revoke all on function public.buscar_atleta_transferencia(text) from public;
grant execute on function public.buscar_atleta_transferencia(text) to authenticated;

create or replace function public.solicitar_transferencia(p_cpf text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
  v_atleta uuid;
  v_origem uuid;
  v_taxa numeric(10, 2);
  v_id uuid;
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;

  select id, clube_id into v_atleta, v_origem
  from public.atletas
  where cpf = regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');

  if v_atleta is null then raise exception 'ATLETA_NAO_ENCONTRADO'; end if;
  if v_origem = v_clube then raise exception 'JA_REGISTRADO_NESTE_CLUBE'; end if;
  if v_origem is null then raise exception 'ATLETA_SEM_CLUBE'; end if;

  select taxa_transferencia into v_taxa from public.federacao_config where id = 1;

  insert into public.transferencias (atleta_id, clube_origem_id, clube_destino_id, valor)
  values (v_atleta, v_origem, v_clube, coalesce(v_taxa, 0))
  returning id into v_id;

  return v_id;
exception
  when unique_violation then raise exception 'TRANSFERENCIA_EM_ABERTO';
end;
$$;

revoke all on function public.solicitar_transferencia(text) from public;
grant execute on function public.solicitar_transferencia(text) to authenticated;

create or replace function public.enviar_comprovante(p_transferencia uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;
  if coalesce(p_path, '') not like v_clube::text || '/%' then raise exception 'ARQUIVO_INVALIDO'; end if;

  update public.transferencias
  set comprovante_path = p_path, status = 'em_analise', motivo = null
  where id = p_transferencia
    and clube_destino_id = v_clube
    and status in ('aguardando_pagamento', 'em_analise');

  if not found then raise exception 'TRANSFERENCIA_INVALIDA'; end if;
end;
$$;

revoke all on function public.enviar_comprovante(uuid, text) from public;
grant execute on function public.enviar_comprovante(uuid, text) to authenticated;

create or replace function public.cancelar_transferencia(p_transferencia uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
begin
  if v_clube is null then raise exception 'SEM_CLUBE'; end if;

  update public.transferencias
  set status = 'cancelada', decidido_em = now()
  where id = p_transferencia
    and clube_destino_id = v_clube
    and status in ('aguardando_pagamento', 'em_analise');

  if not found then raise exception 'TRANSFERENCIA_INVALIDA'; end if;
end;
$$;

revoke all on function public.cancelar_transferencia(uuid) from public;
grant execute on function public.cancelar_transferencia(uuid) to authenticated;

-- Só o admin decide. Ao aprovar, o atleta passa para o clube novo.
create or replace function public.decidir_transferencia(p_transferencia uuid, p_aprovar boolean, p_motivo text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.transferencias%rowtype;
begin
  if public.meu_role() is distinct from 'admin' then raise exception 'SEM_PERMISSAO'; end if;

  select * into t from public.transferencias
  where id = p_transferencia and status in ('aguardando_pagamento', 'em_analise')
  for update;

  if t.id is null then raise exception 'TRANSFERENCIA_INVALIDA'; end if;

  if p_aprovar then
    update public.atletas set clube_id = t.clube_destino_id where id = t.atleta_id;
  end if;

  update public.transferencias set
    status = case when p_aprovar then 'aprovada' else 'recusada' end,
    motivo = nullif(trim(coalesce(p_motivo, '')), ''),
    decidido_por = auth.uid(),
    decidido_em = now()
  where id = t.id;
end;
$$;

revoke all on function public.decidir_transferencia(uuid, boolean, text) from public;
grant execute on function public.decidir_transferencia(uuid, boolean, text) to authenticated;

-- Lista de transferências: o clube vê as que pediu e as que saem dele;
-- admin/consulta veem todas.
create or replace function public.listar_transferencias()
returns table (
  id uuid,
  status text,
  valor numeric,
  motivo text,
  comprovante_path text,
  created_at timestamptz,
  decidido_em timestamptz,
  atleta_nome text,
  atleta_registro integer,
  atleta_foto text,
  origem_nome text,
  destino_nome text,
  sou_destino boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_clube uuid := public.meu_clube_id();
  v_todos boolean := public.pode_ver_dados();
begin
  if v_clube is null and not v_todos then raise exception 'SEM_PERMISSAO'; end if;

  return query
    select t.id, t.status, t.valor, t.motivo, t.comprovante_path, t.created_at, t.decidido_em,
           a.nome, a.registro, a.foto_url, co.nome, cd.nome,
           coalesce(t.clube_destino_id = v_clube, false)
    from public.transferencias t
    join public.atletas a on a.id = t.atleta_id
    left join public.clubes co on co.id = t.clube_origem_id
    left join public.clubes cd on cd.id = t.clube_destino_id
    where v_todos or t.clube_destino_id = v_clube or t.clube_origem_id = v_clube
    order by t.created_at desc;
end;
$$;

revoke all on function public.listar_transferencias() from public;
grant execute on function public.listar_transferencias() to authenticated;

-- ---------------------------------------------------------------------
-- VISÕES PÚBLICAS (sem RG, CPF, telefone ou dados do responsável)
-- ---------------------------------------------------------------------
drop view if exists public.atletas_publico;
create view public.atletas_publico as
  select a.registro, a.nome, a.foto_url, a.created_at,
         c.nome as clube_nome, c.slug as clube_slug, c.escudo_url as clube_escudo
  from public.atletas a
  left join public.clubes c on c.id = a.clube_id and c.ativo;

grant select on public.atletas_publico to anon, authenticated;

drop view if exists public.clubes_publico;
create view public.clubes_publico as
  select c.id, c.nome, c.slug, c.cidade, c.escudo_url, c.created_at,
         (select count(*) from public.atletas a where a.clube_id = c.id)::integer as total_atletas
  from public.clubes c
  where c.ativo;

grant select on public.clubes_publico to anon, authenticated;

-- ---------------------------------------------------------------------
-- STORAGE
-- ---------------------------------------------------------------------
-- Escudos: público para leitura; envia quem é clube ou admin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('escudos', 'escudos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "escudos_upload" on storage.objects;
create policy "escudos_upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'escudos' and public.meu_role() in ('admin', 'clube'));

-- Comprovantes de Pix: PRIVADO. Cada clube envia na própria pasta
-- (<id do clube>/arquivo); só o clube dono e admin/consulta abrem.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprovantes', 'comprovantes', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "comprovantes_upload" on storage.objects;
create policy "comprovantes_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'comprovantes'
    and (storage.foldername(name))[1] = public.meu_clube_id()::text
  );

drop policy if exists "comprovantes_select" on storage.objects;
create policy "comprovantes_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'comprovantes'
    and (public.pode_ver_dados() or (storage.foldername(name))[1] = public.meu_clube_id()::text)
  );
