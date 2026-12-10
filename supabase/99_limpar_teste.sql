-- =====================================================================
-- APAGA os dados de teste criados pelo 98_dados_teste.sql
-- (só mexe no que tem "TESTE" no nome / e-mails @teste.fem7soc)
-- =====================================================================
delete from public.transferencias
where atleta_id in (select id from public.atletas where nome like 'TESTE %');

delete from public.lista_atletas
where atleta_id in (select id from public.atletas where nome like 'TESTE %');

delete from public.atletas where nome like 'TESTE %';
delete from public.inscricoes where nome like 'TESTE %';
delete from public.listas where clube_id in (select id from public.clubes where nome like 'TESTE %');
delete from public.clubes where nome like 'TESTE %';
delete from public.perfis where email like '%@teste.fem7soc';
delete from auth.identities where user_id in (select id from auth.users where email like '%@teste.fem7soc');
delete from auth.users where email like '%@teste.fem7soc';

update public.federacao_config
set taxa_transferencia = 0, chave_pix = null, favorecido_pix = null
where id = 1 and chave_pix = 'pix-de-teste@fem7soc.com.br';
