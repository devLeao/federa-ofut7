import { formatCpf, formatRegistro } from '@/lib/atletas'

export type Clube = {
  id: string
  nome: string
  slug: string
  cidade: string | null
  endereco: string | null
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
  observacoes: string | null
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
  TELEFONE_INVALIDO: 'Informe o telefone do atleta com DDD.',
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

// Logo da federação em base64 para o PDF
async function carregarLogo(): Promise<string | null> {
  try {
    const blob = await fetch('/logo.png').then((r) => (r.ok ? r.blob() : Promise.reject()))
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

// PDF no mesmo modelo da "Ficha de Inscrição de Clubes" em papel da FEM7SOC
export async function gerarPdfDocumento(dados: {
  numero: number
  data: string
  observacoes: string | null
  clube: Pick<Clube, 'nome' | 'responsavel_nome' | 'responsavel_cpf' | 'responsavel_telefone' | 'responsavel_email' | 'endereco' | 'cidade'>
  atletas: { registro: number; nome: string; cpf: string; telefone: string | null }[]
}) {
  const { jsPDF } = await import('jspdf')
  const logo = await carregarLogo()
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })

  const X = 13
  const W = 184
  const LINHA = 5.6
  const colLabel = 30
  // Colunas da tabela de atletas: Nº inscrição | Nome | CPF | Telefone
  const cols = [30, 104, 25, 25]
  const LINHAS_MINIMAS = 22

  const nomeArquivo = `ficha-inscricao-${String(dados.numero).padStart(5, '0')}-${slugify(dados.clube.nome)}.pdf`
  const contato = [dados.clube.responsavel_telefone ? formatTelefone(dados.clube.responsavel_telefone) : '', dados.clube.responsavel_email || '']
    .filter(Boolean)
    .join('  •  ')
  const endereco = [dados.clube.endereco, dados.clube.cidade].filter(Boolean).join(' - ')

  pdf.setDrawColor(0)
  pdf.setTextColor(0)

  // Cabeçalho, campos do clube e título ATLETAS. Repete em cada página.
  const cabecalho = (pagina: number, totalPaginas: number) => {
    let y = 20
    const topo = y
    // Logo + título
    pdf.setLineWidth(0.5)
    pdf.setFillColor(242, 242, 242)
    pdf.rect(X + colLabel, y, W - colLabel, 13, 'F')
    pdf.rect(X + colLabel, y + 13, W - colLabel, 8, 'F')
    if (logo) pdf.addImage(logo, 'PNG', X + 4, y + 1.5, 22, 18)
    pdf.setFont('helvetica', 'bolditalic')
    pdf.setFontSize(13)
    pdf.text('FEDERAÇÃO MINEIRA DE FUTEBOL 7 SOCIETY', X + colLabel + (W - colLabel) / 2, y + 8.5, { align: 'center' })
    pdf.setFontSize(9.5)
    pdf.text('FICHA DE INSCRIÇÃO DE CLUBES', X + colLabel + (W - colLabel) / 2, y + 18.3, { align: 'center' })
    pdf.setLineWidth(0.25)
    pdf.line(X + colLabel, y, X + colLabel, y + 21)
    pdf.line(X + colLabel, y + 13, X + W, y + 13)
    y += 21

    // Campos do clube
    const campos: [string, string][] = [
      ['EQUIPE:', dados.clube.nome.toUpperCase()],
      ['RESPONSAVEL:', (dados.clube.responsavel_nome || '').toUpperCase()],
      ['CPF:', dados.clube.responsavel_cpf ? formatCpf(dados.clube.responsavel_cpf) : ''],
      ['CONTATO:', contato],
      ['ENDEREÇO:', endereco.toUpperCase()],
    ]
    pdf.setFontSize(8)
    campos.forEach(([label, valor]) => {
      pdf.line(X, y, X + W, y)
      pdf.setFont('helvetica', 'normal')
      pdf.text(label, X + 1.2, y + 4)
      pdf.setFont('helvetica', 'bold')
      pdf.text(pdf.splitTextToSize(valor, W - colLabel - 3)[0] || '', X + colLabel + 2, y + 4)
      pdf.line(X + colLabel, y, X + colLabel, y + LINHA)
      y += LINHA
    })

    // Faixa ATLETAS
    pdf.line(X, y, X + W, y)
    pdf.setFillColor(242, 242, 242)
    pdf.rect(X, y, W, 6.5, 'F')
    pdf.setFont('helvetica', 'bolditalic')
    pdf.setFontSize(10)
    pdf.text('ATLETAS', X + W / 2, y + 4.7, { align: 'center' })
    y += 6.5
    pdf.line(X, y, X + W, y)

    // Cabeçalho da tabela
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7.5)
    let cx = X
    const titulos = ['Nº INSCRIÇÃO', 'NOME', 'CPF', 'TELEFONE']
    titulos.forEach((t, i) => {
      if (i === 0) pdf.text(t, cx + 1.2, y + 3.9)
      else pdf.text(t, cx + cols[i] / 2, y + 3.9, { align: 'center' })
      cx += cols[i]
    })

    // Rodapé com documento, data e página
    pdf.setFontSize(7)
    pdf.setTextColor(110)
    pdf.text(
      `Documento nº ${String(dados.numero).padStart(5, '0')}  •  ${new Date(dados.data).toLocaleDateString('pt-BR')}  •  Página ${pagina} de ${totalPaginas}`,
      X + W,
      290,
      { align: 'right' },
    )
    pdf.setTextColor(0)
    return { topo, y }
  }

  // Quantas linhas cabem por página: a última precisa de espaço para as observações
  const porPaginaCheia = 36
  const porUltima = LINHAS_MINIMAS
  const total = dados.atletas.length
  const paginas = total <= porUltima ? 1 : 1 + Math.ceil((total - porUltima) / porPaginaCheia)

  let indice = 0
  for (let p = 1; p <= paginas; p++) {
    if (p > 1) pdf.addPage()
    const ultima = p === paginas
    // Páginas do meio enchem até 36 linhas, deixando pelo menos 1 atleta para a última
    const linhasNaPagina = ultima ? Math.max(porUltima, total - indice) : Math.min(porPaginaCheia, total - indice - 1)
    const { topo, y: inicio } = cabecalho(p, paginas)
    let y = inicio + LINHA

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8.5)
    for (let l = 0; l < linhasNaPagina; l++) {
      pdf.line(X, y, X + W, y)
      const a = dados.atletas[indice]
      if (a) {
        let cx = X
        pdf.text(formatRegistro(a.registro), cx + 1.5, y + 4)
        cx += cols[0]
        pdf.text(pdf.splitTextToSize(a.nome.toUpperCase(), cols[1] - 3)[0], cx + 1.5, y + 4)
        cx += cols[1]
        pdf.text(formatCpf(a.cpf), cx + cols[2] / 2, y + 4, { align: 'center' })
        cx += cols[2]
        pdf.text(a.telefone ? formatTelefone(a.telefone) : '', cx + cols[3] / 2, y + 4, { align: 'center' })
        indice++
      }
      y += LINHA
    }
    pdf.line(X, y, X + W, y)

    // Linhas verticais da tabela
    let cx = X
    for (let i = 0; i < cols.length - 1; i++) {
      cx += cols[i]
      pdf.line(cx, inicio, cx, y)
    }

    if (ultima) {
      // OBSERVAÇÕES
      pdf.setFillColor(242, 242, 242)
      pdf.rect(X, y, W, 6.5, 'F')
      pdf.setFont('helvetica', 'bolditalic')
      pdf.setFontSize(10)
      pdf.text('OBSERVAÇÕES', X + W / 2, y + 4.7, { align: 'center' })
      y += 6.5
      pdf.line(X, y, X + W, y)
      const fim = Math.max(y + 40, 262)
      if (dados.observacoes) {
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(9)
        pdf.text(pdf.splitTextToSize(dados.observacoes, W - 6), X + 3, y + 5.5)
      }
      y = fim
    }

    // Moldura grossa externa, como na ficha de papel
    pdf.setLineWidth(0.6)
    pdf.rect(X, topo, W, y - topo)
    pdf.setLineWidth(0.25)
  }

  pdf.save(nomeArquivo)
}
