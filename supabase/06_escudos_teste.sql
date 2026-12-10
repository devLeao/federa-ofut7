-- =====================================================================
-- Escudos e endereço de exemplo para os times de TESTE
-- (os escudos são arquivos do próprio site: public/escudos-teste)
-- =====================================================================
update public.clubes
set escudo_url = '/escudos-teste/leoes-fc.svg',
    endereco = coalesce(endereco, 'Rua dos Esportes, 100 - Centro')
where slug = 'teste-leoes-fc';

update public.clubes
set escudo_url = '/escudos-teste/real-norte.svg',
    endereco = coalesce(endereco, 'Av. Norte, 250 - Morro Alto')
where slug = 'teste-real-norte';
