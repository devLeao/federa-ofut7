'use client'
import { supabase } from '@/lib/supabase'
import { AtletaCarteirinha } from '@/lib/atletas'
import { AtletaCompleto, Clube, gerarPdfDocumento, Lista, slugify } from '@/lib/clubes'
import { gerarPdfCarteirinha, gerarPdfCarteirinhas } from '@/components/Carteirinha'

// A carteirinha é a identidade do atleta: não leva o clube
export function paraCarteirinha(a: AtletaCompleto): AtletaCarteirinha {
  return {
    nome: a.nome,
    rg: a.rg,
    cpf: a.cpf,
    dataNascimento: a.data_nascimento,
    registro: a.registro,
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
    .sort((a, b) => a.registro - b.registro)
}

// PDF no modelo da Ficha de Inscrição de Clubes oficial
export async function baixarDocumento(lista: Lista, clube: Clube) {
  const atletas = await atletasDaLista(lista.id)
  await gerarPdfDocumento({
    numero: lista.numero,
    data: lista.created_at,
    observacoes: lista.observacoes,
    clube,
    atletas,
  })
}

export async function baixarCarteirinhasDaLista(lista: Lista) {
  const atletas = await atletasDaLista(lista.id)
  await gerarPdfCarteirinhas(
    atletas.map((a) => ({ atleta: paraCarteirinha(a), fotoUrl: a.foto_url })),
    `carteirinhas-documento-${String(lista.numero).padStart(5, '0')}.pdf`,
  )
}

export async function baixarCarteirinhas(atletas: AtletaCompleto[], nome: string) {
  await gerarPdfCarteirinhas(
    atletas.map((a) => ({ atleta: paraCarteirinha(a), fotoUrl: a.foto_url })),
    `carteirinhas-${slugify(nome) || 'atletas'}.pdf`,
  )
}

export async function baixarCarteirinha(a: AtletaCompleto) {
  await gerarPdfCarteirinha(paraCarteirinha(a), a.foto_url)
}
