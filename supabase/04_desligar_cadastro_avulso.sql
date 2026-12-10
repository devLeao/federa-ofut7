-- =====================================================================
-- Rodar SÓ DEPOIS que a versão com clubes estiver publicada no site.
-- Desliga o cadastro avulso de atletas (agora o registro é feito pelos
-- clubes). Antes disso, a página antiga de cadastro ainda usa esta função.
-- =====================================================================
revoke execute on function public.cadastrar_atleta(text, text, text, date, text) from anon, authenticated;
