'use client'
import { supabase } from '@/lib/supabase'
import { AtletaCarteirinha } from '@/lib/atletas'
import { AtletaCompleto, gerarPdfDocumento, Lista, slugify } from '@/lib/clubes'
import { gerarPdfCarteirinha, gerarPdfCarteirinhas } from '@/components/Carteirinha'

export function paraCarteirinha(a: AtletaCompleto, clubeNome: string | null): AtletaCarteirinha {
  return {
    nome: a.nome,
    rg: a.rg,
    cpf: a.cpf,
    dataNascimento: a.data_nascimento,
    registro: a.registro,
    clube: clubeNome,
  }
}

// Atletas de um documento (só volta quem o usuário pode ver pelo RLS)
export async function atletasDaLista(listaId: string) {
  const { data, error } = await supabase
    .from('lista_atletas')
    .select('atletas(*)')
    .eq('lista_id', listaId)
  if (error) throw error
  return ((data || []) as unknown as { atletas: AtletaCompleto | null }[])
    .map((linha) => linha.atletas)
    .filter((a): a is AtletaCompleto => !!a)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

export async function baixarDocumento(lista: Lista, clubeNome: string, responsavel: string | null) {
  const atletas = await atletasDaLista(lista.id)
  await gerarPdfDocumento({
    numero: lista.numero,
    data: lista.created_at,
    clube: clubeNome,
    responsavel,
    atletas,
  })
}

export async function baixarCarteirinhasDaLista(lista: Lista, clubeNome: string) {
  const atletas = await atletasDaLista(lista.id)
  await gerarPdfCarteirinhas(
    atletas.map((a) => ({ atleta: paraCarteirinha(a, clubeNome), fotoUrl: a.foto_url })),
    `carteirinhas-documento-${String(lista.numero).padStart(5, '0')}.pdf`,
  )
}

export async function baixarCarteirinhas(atletas: AtletaCompleto[], clubeNome: string | null, nome: string) {
  await gerarPdfCarteirinhas(
    atletas.map((a) => ({ atleta: paraCarteirinha(a, clubeNome), fotoUrl: a.foto_url })),
    `carteirinhas-${slugify(nome) || 'atletas'}.pdf`,
  )
}

export async function baixarCarteirinha(a: AtletaCompleto, clubeNome: string | null) {
  await gerarPdfCarteirinha(paraCarteirinha(a, clubeNome), a.foto_url)
}
