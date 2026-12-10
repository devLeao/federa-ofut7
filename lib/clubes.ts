import { formatCpf, formatData, formatRegistro } from '@/lib/atletas'

export type Clube = {
  id: string
  nome: string
  slug: string
  cidade: string | null
  escudo_url: string | null
  responsavel_nome: string | null
  responsavel_cpf: string | null
  responsavel_telefone: string | null
  responsavel_email: string | null
  user_id: string | null
  convite_token: string
  convite_ativo: boolean
  ativo: boolean
  created_at: string
}

export type ClubePublico = {
  id: string
  nome: string
  slug: string
  cidade: string | null
  escudo_url: string | null
  created_at: string
  total_atletas: number
}

export type Inscricao = {
  id: string
  clube_id: string
  nome: string
  rg: string
  cpf: string
  data_nascimento: string
  foto_url: string
  telefone: string | null
  origem: 'clube' | 'link'
  created_at: string
}

export type AtletaCompleto = {
  id: string
  registro: number
  nome: string
  rg: string
  cpf: string
  data_nascimento: string
  foto_url: string
  telefone: string | null
  clube_id: string | null
  created_at: string
  clubes?: { nome: string } | null
}

export type Lista = {
  id: string
  numero: number
  clube_id: string
  total: number
  created_at: string
}

export type StatusTransferencia = 'aguardando_pagamento' | 'em_analise' | 'aprovada' | 'recusada' | 'cancelada'

export type Transferencia = {
  id: string
  status: StatusTransferencia
  valor: number
  motivo: string | null
  comprovante_path: string | null
  created_at: string
  decidido_em: string | null
  atleta_nome: string
  atleta_registro: number
  atleta_foto: string
  origem_nome: string | null
  destino_nome: string | null
  sou_destino: boolean
}

export type ConfigFederacao = {
  taxa_transferencia: number
  chave_pix: string | null
  favorecido_pix: string | null
}

export const statusTransferencia: Record<StatusTransferencia, { label: string; cor: string }> = {
  aguardando_pagamento: { label: 'Aguardando pagamento', cor: 'bg-amber-100 text-amber-800 border-amber-200' },
  em_analise: { label: 'Comprovante em análise', cor: 'bg-blue-100 text-blue-800 border-blue-200' },
  aprovada: { label: 'Aprovada', cor: 'bg-green-100 text-green-800 border-green-200' },
  recusada: { label: 'Recusada', cor: 'bg-red-100 text-red-800 border-red-200' },
  cancelada: { label: 'Cancelada', cor: 'bg-gray-100 text-gray-600 border-gray-200' },
}

// "Esporte Clube Vila Nova" -> "esporte-clube-vila-nova"
export function slugify(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

export function formatMoeda(valor: number) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// (31) 99999-9999 enquanto digita
export function formatTelefone(value: string) {
  const d = value.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

// Traduz os erros que as funções do banco devolvem
const mensagens: Record<string, string> = {
  CPF_INVALIDO: 'CPF inválido. Confira os números.',
  NOME_INVALIDO: 'Informe o nome completo.',
  RG_INVALIDO: 'Informe um RG válido.',
  DATA_INVALIDA: 'Informe uma data de nascimento válida.',
  FOTO_OBRIGATORIA: 'A foto do atleta é obrigatória.',
  JA_REGISTRADO_NESTE_CLUBE: 'Este atleta já está registrado neste clube.',
  REGISTRADO_EM_OUTRO_CLUBE:
    'Este atleta já está registrado por outro clube. Para trazê-lo, o clube precisa pedir uma transferência.',
  LINK_INVALIDO: 'Este link de inscrição não está mais ativo. Peça um link novo ao seu clube.',
  SEM_CLUBE: 'Seu acesso não está vinculado a um clube ativo. Fale com a federação.',
  LISTA_VAZIA: 'Selecione pelo menos um atleta.',
  ATLETA_NAO_ENCONTRADO: 'Nenhum atleta registrado na federação com este CPF.',
  ATLETA_SEM_CLUBE: 'Este atleta não tem clube. Basta inscrevê-lo normalmente, sem transferência.',
  TRANSFERENCIA_EM_ABERTO: 'Já existe uma transferência em andamento para este atleta.',
  TRANSFERENCIA_INVALIDA: 'Esta transferência não pode mais ser alterada.',
  ARQUIVO_INVALIDO: 'Arquivo de comprovante inválido.',
  SEM_PERMISSAO: 'Você não tem permissão para esta ação.',
}

export function traduzirErro(error: unknown) {
  const message = (error as { message?: string })?.message || ''
  const codigo = Object.keys(mensagens).find((c) => message.includes(c))
  if (codigo) return mensagens[codigo]
  if (message.includes('duplicate key')) return 'Este registro já existe.'
  return message || 'Ocorreu um erro. Tente novamente.'
}

// PDF do documento oficial: lista de atletas vinculados ao clube
export async function gerarPdfDocumento(dados: {
  numero: number
  data: string
  clube: string
  responsavel: string | null
  atletas: { registro: number; nome: string; cpf: string; data_nascimento: string }[]
}) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210
  const margem = 16

  // Cabeçalho
  pdf.setFillColor(179, 19, 18)
  pdf.rect(0, 0, W, 30, 'F')
  pdf.setTextColor(255, 255, 255)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(15)
  pdf.text('FEDERAÇÃO MINEIRA DE FUTEBOL 7 SOCIETY', margem, 13)
  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'normal')
  pdf.text('Documento de vínculo de atletas ao clube', margem, 21)
  pdf.setFont('helvetica', 'bold')
  pdf.text(`Nº ${String(dados.numero).padStart(5, '0')}`, W - margem, 13, { align: 'right' })
  pdf.setFont('helvetica', 'normal')
  pdf.text(new Date(dados.data).toLocaleDateString('pt-BR'), W - margem, 21, { align: 'right' })

  pdf.setTextColor(20, 20, 20)
  pdf.setFontSize(11)
  pdf.setFont('helvetica', 'bold')
  pdf.text(`Clube: ${dados.clube}`, margem, 42)
  pdf.setFont('helvetica', 'normal')
  if (dados.responsavel) pdf.text(`Representante: ${dados.responsavel}`, margem, 49)
  pdf.text(`Total de atletas: ${dados.atletas.length}`, margem, dados.responsavel ? 56 : 49)

  // Tabela
  const colunas = [
    { titulo: 'REGISTRO', x: margem },
    { titulo: 'NOME', x: margem + 26 },
    { titulo: 'CPF', x: margem + 112 },
    { titulo: 'NASCIMENTO', x: margem + 150 },
  ]
  let y = 68

  const cabecalhoTabela = () => {
    pdf.setFillColor(240, 240, 240)
    pdf.rect(margem - 2, y - 5, W - margem * 2 + 4, 8, 'F')
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(8)
    colunas.forEach((c) => pdf.text(c.titulo, c.x, y))
    y += 8
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
  }

  cabecalhoTabela()
  dados.atletas.forEach((a, i) => {
    if (y > 270) {
      pdf.addPage()
      y = 20
      cabecalhoTabela()
    }
    if (i % 2 === 1) {
      pdf.setFillColor(250, 250, 250)
      pdf.rect(margem - 2, y - 5, W - margem * 2 + 4, 7, 'F')
    }
    pdf.text(formatRegistro(a.registro), colunas[0].x, y)
    pdf.text(pdf.splitTextToSize(a.nome.toUpperCase(), 82)[0], colunas[1].x, y)
    pdf.text(formatCpf(a.cpf), colunas[2].x, y)
    pdf.text(formatData(a.data_nascimento), colunas[3].x, y)
    y += 7
  })

  // Assinaturas
  if (y > 240) {
    pdf.addPage()
    y = 30
  }
  y += 25
  pdf.setDrawColor(120, 120, 120)
  pdf.line(margem, y, margem + 75, y)
  pdf.line(W - margem - 75, y, W - margem, y)
  pdf.setFontSize(9)
  pdf.text('Representante do clube', margem + 37.5, y + 5, { align: 'center' })
  pdf.text('Federação (FEM7SOC)', W - margem - 37.5, y + 5, { align: 'center' })

  pdf.setFontSize(7)
  pdf.setTextColor(130, 130, 130)
  pdf.text('Documento gerado pelo sistema da FEM7SOC. Os atletas listados estão registrados e vinculados ao clube acima.', W / 2, 290, { align: 'center' })

  pdf.save(`documento-${String(dados.numero).padStart(5, '0')}-${slugify(dados.clube)}.pdf`)
}
