-- =====================================================================
-- AJUSTES PARA SEGUIR A FICHA OFICIAL DE INSCRIÇÃO - FEM7SOC
-- Rodar DEPOIS do 03_clubes.sql. Pode rodar mais de uma vez.
--  - Endereço do clube
--  - Observações no documento (lista de atletas)
--  - Telefone do atleta obrigatório
--  - Numeração das carteirinhas começando em 000002
--    (000001 é a carteirinha física do Gonzaga)
-- =====================================================================

-- ---------------------------------------------------------------------
-- ENDEREÇO DO CLUBE
-- ---------------------------------------------------------------------
alter table public.clubes add column if not exists endereco text;

drop function if exists public.atualizar_meu_clube(text, text, text, text, text, text, text);

create or replace function public.atualizar_meu_clube(
  p_nome text,
  p_cidade text,
  p_endereco text,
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
    endereco = nullif(trim(coalesce(p_endereco, '')), ''),
    escudo_url = nullif(trim(coalesce(p_escudo_url, '')), ''),
    responsavel_nome = nullif(trim(coalesce(p_responsavel_nome, '')), ''),
    responsavel_cpf = v_cpf,
    responsavel_telefone = nullif(trim(coalesce(p_responsavel_telefone, '')), ''),
    responsavel_email = nullif(lower(trim(coalesce(p_responsavel_email, ''))), '')
  where id = v_clube;
end;
$$;

revoke all on function public.atualizar_meu_clube(text, text, text, text, text, text, text, text) from public;
grant execute on function public.atualizar_meu_clube(text, text, text, text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- TELEFONE DO ATLETA OBRIGATÓRIO (está na ficha oficial)
-- Vale para inscrições novas; quem já está registrado não é afetado.
-- ---------------------------------------------------------------------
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
  v_tel text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_atleta_clube uuid;
  v_existe boolean;
begin
  if v_cpf !~ '^[0-9]{11}$' then raise exception 'CPF_INVALIDO'; end if;
  if char_length(trim(coalesce(p_nome, ''))) < 3 then raise exception 'NOME_INVALIDO'; end if;
  if char_length(trim(coalesce(p_rg, ''))) < 4 then raise exception 'RG_INVALIDO'; end if;
  if p_data_nascimento is null or p_data_nascimento > current_date then raise exception 'DATA_INVALIDA'; end if;
  if coalesce(p_foto_url, '') = '' then raise exception 'FOTO_OBRIGATORIA'; end if;
  if char_length(v_tel) < 10 then raise exception 'TELEFONE_INVALIDO'; end if;

  select true, clube_id into v_existe, v_atleta_clube from public.atletas where cpf = v_cpf;
  if v_existe and v_atleta_clube = p_clube then raise exception 'JA_REGISTRADO_NESTE_CLUBE'; end if;
  if v_existe and v_atleta_clube is not null then raise exception 'REGISTRADO_EM_OUTRO_CLUBE'; end if;

  insert into public.inscricoes (clube_id, nome, rg, cpf, data_nascimento, foto_url, telefone, origem)
  values (p_clube, trim(p_nome), upper(trim(p_rg)), v_cpf, p_data_nascimento, p_foto_url, v_tel, p_origem)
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

-- ---------------------------------------------------------------------
-- OBSERVAÇÕES NO DOCUMENTO
-- ---------------------------------------------------------------------
alter table public.listas add column if not exists observacoes text;

drop function if exists public.registrar_lista(uuid[]);

create or replace function public.registrar_lista(p_inscricoes uuid[], p_observacoes text default null)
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

  insert into public.listas (clube_id, observacoes)
  values (v_clube, nullif(trim(coalesce(p_observacoes, '')), ''))
  returning id, numero into v_lista, v_numero;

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

revoke all on function public.registrar_lista(uuid[], text) from public;
grant execute on function public.registrar_lista(uuid[], text) to authenticated;

-- ---------------------------------------------------------------------
-- NUMERAÇÃO: próximo registro = 000002, pulando números já usados
-- ---------------------------------------------------------------------
create or replace function public.proximo_registro()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v integer;
begin
  loop
    v := nextval('public.atletas_registro_seq');
    exit when not exists (select 1 from public.atletas where registro = v);
  end loop;
  return v;
end;
$$;

revoke all on function public.proximo_registro() from public;

alter table public.atletas alter column registro set default public.proximo_registro();

-- O 000001 fica reservado para a carteirinha do Gonzaga
select setval('public.atletas_registro_seq', 1, true);
