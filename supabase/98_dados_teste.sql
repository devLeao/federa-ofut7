-- =====================================================================
-- DADOS DE TESTE do sistema de clubes (tudo com "TESTE" no nome)
-- Para apagar depois: rodar 99_limpar_teste.sql
-- Logins:  leoes@teste.fem7soc  /  realnorte@teste.fem7soc   senha: TesteClube2026
-- =====================================================================
do $$
declare
  u_a uuid := gen_random_uuid();
  u_b uuid := gen_random_uuid();
  c_a uuid;
  c_b uuid;
  l_a uuid;
  l_b uuid;
  r record;
  v_atleta uuid;
  v_transfer_atleta uuid;
  v_pendente_atleta uuid;
begin
  if exists (select 1 from public.clubes where nome like 'TESTE %') then
    raise exception 'Os dados de teste já existem. Rode o 99_limpar_teste.sql antes.';
  end if;

  -- Logins dos representantes
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values
    ('00000000-0000-0000-0000-000000000000', u_a, 'authenticated', 'authenticated', 'leoes@teste.fem7soc',
     extensions.crypt('TesteClube2026', extensions.gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"full_name":"TESTE Marcos Leão"}', now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', u_b, 'authenticated', 'authenticated', 'realnorte@teste.fem7soc',
     extensions.crypt('TesteClube2026', extensions.gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"full_name":"TESTE Ana Norte"}', now(), now(), '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values
    (gen_random_uuid(), u_a, u_a::text, jsonb_build_object('sub', u_a::text, 'email', 'leoes@teste.fem7soc', 'email_verified', true), 'email', now(), now(), now()),
    (gen_random_uuid(), u_b, u_b::text, jsonb_build_object('sub', u_b::text, 'email', 'realnorte@teste.fem7soc', 'email_verified', true), 'email', now(), now(), now());

  insert into public.perfis (id, nome, email, role) values
    (u_a, 'TESTE Marcos Leão', 'leoes@teste.fem7soc', 'clube'),
    (u_b, 'TESTE Ana Norte', 'realnorte@teste.fem7soc', 'clube');

  -- Clubes
  insert into public.clubes (nome, slug, cidade, endereco, escudo_url, responsavel_nome, responsavel_cpf, responsavel_telefone, responsavel_email, user_id)
  values ('TESTE Leões FC', 'teste-leoes-fc', 'Belo Horizonte', 'Rua dos Esportes, 100 - Centro', '/escudos-teste/leoes-fc.svg', 'TESTE Marcos Leão', '52808414803', '31988887777', 'leoes@teste.fem7soc', u_a)
  returning id into c_a;
  insert into public.clubes (nome, slug, cidade, endereco, escudo_url, responsavel_nome, responsavel_cpf, responsavel_telefone, responsavel_email, user_id)
  values ('TESTE Real Norte', 'teste-real-norte', 'Vespasiano', 'Av. Norte, 250 - Morro Alto', '/escudos-teste/real-norte.svg', 'TESTE Ana Norte', '52538885353', '31977776666', 'realnorte@teste.fem7soc', u_b)
  returning id into c_b;

  -- Documento nº 1: elenco do Leões
  insert into public.listas (clube_id, criada_por, total) values (c_a, u_a, 6) returning id into l_a;
  for r in select * from (values
    ('TESTE Bruno Henrique Costa','MG-93.149.174','81590830172','2000-03-13'::date,'https://randomuser.me/api/portraits/men/11.jpg','31994550734'),
    ('TESTE Gabriel Silva Rocha','MG-21.664.534','09139099636','2003-02-08'::date,'https://randomuser.me/api/portraits/men/12.jpg','31981663941'),
    ('TESTE Lucas Pereira Souza','MG-27.396.529','28194821983','1997-01-18'::date,'https://randomuser.me/api/portraits/men/13.jpg','31999166438'),
    ('TESTE Matheus Oliveira Lima','MG-80.829.164','90937865710','1996-06-04'::date,'https://randomuser.me/api/portraits/men/14.jpg','31999648195'),
    ('TESTE Rafael Almeida Santos','MG-41.913.284','31948757443','2004-06-10'::date,'https://randomuser.me/api/portraits/men/15.jpg','31982456213'),
    ('TESTE Vinicius Carvalho Dias','MG-31.875.450','27601895548','1993-09-14'::date,'https://randomuser.me/api/portraits/men/16.jpg','31991750036')
  ) as t(nome, rg, cpf, nasc, foto, tel) loop
    insert into public.atletas (nome, rg, cpf, data_nascimento, foto_url, telefone, clube_id)
    values (r.nome, r.rg, r.cpf, r.nasc, r.foto, r.tel, c_a) returning id into v_atleta;
    insert into public.lista_atletas values (l_a, v_atleta);
    if r.nome like '%Vinicius%' then v_transfer_atleta := v_atleta; end if;
    if r.nome like '%Rafael%' then v_pendente_atleta := v_atleta; end if;
  end loop;

  -- Documento nº 2: elenco do Real Norte
  insert into public.listas (clube_id, criada_por, total) values (c_b, u_b, 6) returning id into l_b;
  for r in select * from (values
    ('TESTE Thiago Ribeiro Gomes','MG-68.170.960','14710497443','2005-10-26'::date,'https://randomuser.me/api/portraits/men/31.jpg','31992945012'),
    ('TESTE Felipe Martins Araujo','MG-55.272.725','17034236666','2001-01-15'::date,'https://randomuser.me/api/portraits/men/32.jpg','31996660000'),
    ('TESTE Diego Fernandes Melo','MG-61.662.384','26846563202','1992-03-15'::date,'https://randomuser.me/api/portraits/men/33.jpg','31982784504'),
    ('TESTE Caio Barbosa Nunes','MG-94.338.112','79244026830','1995-03-08'::date,'https://randomuser.me/api/portraits/men/34.jpg','31992390093'),
    ('TESTE Igor Teixeira Ramos','MG-75.732.770','07866661707','2000-03-23'::date,'https://randomuser.me/api/portraits/men/35.jpg','31993436625'),
    ('TESTE Pedro Lucas Moreira','MG-36.551.266','15901092872','1991-04-03'::date,'https://randomuser.me/api/portraits/men/36.jpg','31983404579')
  ) as t(nome, rg, cpf, nasc, foto, tel) loop
    insert into public.atletas (nome, rg, cpf, data_nascimento, foto_url, telefone, clube_id)
    values (r.nome, r.rg, r.cpf, r.nasc, r.foto, r.tel, c_b) returning id into v_atleta;
    insert into public.lista_atletas values (l_b, v_atleta);
  end loop;

  -- Fichas ainda não enviadas (aparecem na aba Inscrições do Leões)
  insert into public.inscricoes (clube_id, nome, rg, cpf, data_nascimento, foto_url, telefone, origem)
  select c_a, nome, rg, cpf, nasc, foto, tel, origem from (values
    ('TESTE Joao Victor Cardoso','MG-19.995.312','96245957125','2001-10-01'::date,'https://randomuser.me/api/portraits/men/51.jpg','31983870621','link'),
    ('TESTE Eduardo Mendes Faria','MG-71.419.187','21547280301','2005-08-16'::date,'https://randomuser.me/api/portraits/men/52.jpg','31997725376','clube')
  ) as t(nome, rg, cpf, nasc, foto, tel, origem);

  -- Transferência já aprovada: Vinicius saiu do Leões para o Real Norte
  update public.atletas set clube_id = c_b where id = v_transfer_atleta;
  insert into public.transferencias (atleta_id, clube_origem_id, clube_destino_id, valor, status, solicitado_por, decidido_em, created_at)
  values (v_transfer_atleta, c_a, c_b, 50, 'aprovada', u_b, now(), now() - interval '1 day');

  -- Transferência esperando pagamento: Real Norte quer o Rafael do Leões
  insert into public.transferencias (atleta_id, clube_origem_id, clube_destino_id, valor, status, solicitado_por)
  values (v_pendente_atleta, c_a, c_b, 50, 'aguardando_pagamento', u_b);
end $$;

-- Taxa e Pix de exemplo, só se ainda não foram configurados
update public.federacao_config
set taxa_transferencia = 50, chave_pix = 'pix-de-teste@fem7soc.com.br', favorecido_pix = 'TESTE Federação'
where id = 1 and chave_pix is null;
