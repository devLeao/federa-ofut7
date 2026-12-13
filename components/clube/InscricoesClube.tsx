'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatCpf, formatData } from '@/lib/atletas'
import { Clube, Inscricao, Lista, traduzirErro } from '@/lib/clubes'
import { baixarCarteirinhasDaLista, baixarDocumento } from '@/lib/documentos'
import FormAtleta, { DadosAtleta } from '@/components/FormAtleta'
import {
  AlertTriangle, CheckCircle2, Copy, FileCheck2, IdCard, Link2, Loader2, MessageCircle,
  RefreshCw, Trash2, UserPlus, Users, X,
} from 'lucide-react'

type Props = {
  clube: Clube
  onClubeAtualizado: () => void
  onRegistrado: () => void
}

type Resultado = {
  lista: Lista | null
  registrados: number
  ignorados: { nome: string; motivo: string }[]
}

export default function InscricoesClube({ clube, onClubeAtualizado, onRegistrado }: Props) {
  const [inscricoes, setInscricoes] = useState<Inscricao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [selecionadas, setSelecionadas] = useState<Set<string>>(new Set())
  const [mostrarForm, setMostrarForm] = useState(false)
  const [registrando, setRegistrando] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [baixando, setBaixando] = useState<'' | 'doc' | 'cart'>('')
  const [copiado, setCopiado] = useState(false)
  const [erro, setErro] = useState('')
  const [salvoAgora, setSalvoAgora] = useState('')
  const [observacoes, setObservacoes] = useState('')

  const link = typeof window !== 'undefined' ? `${window.location.origin}/inscricao/${clube.convite_token}` : ''

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('inscricoes')
      .select('*')
      .eq('clube_id', clube.id)
      .order('created_at', { ascending: false })
    if (error) setErro(traduzirErro(error))
    const lista = (data as Inscricao[]) || []
    setInscricoes(lista)
    // Mantém marcadas só as que ainda existem
    setSelecionadas((atual) => new Set([...atual].filter((id) => lista.some((i) => i.id === id))))
    setCarregando(false)
  }, [clube.id])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function salvarManual(dados: DadosAtleta) {
    const { error } = await supabase.rpc('adicionar_inscricao', {
      p_nome: dados.nome,
      p_rg: dados.rg,
      p_cpf: dados.cpf,
      p_data_nascimento: dados.dataNascimento,
      p_foto_url: dados.fotoUrl,
      p_telefone: dados.telefone || null,
    })
    if (error) throw error
    setSalvoAgora(dados.nome)
    carregar()
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      prompt('Copie o link:', link)
    }
  }

  async function configurarLink(ativo: boolean, novo = false) {
    if (novo && !confirm('Gerar um link novo? O link antigo para de funcionar na hora.')) return
    const { error } = await supabase.rpc('configurar_convite', { p_ativo: ativo, p_novo_link: novo })
    if (error) return alert(traduzirErro(error))
    onClubeAtualizado()
  }

  async function remover(inscricao: Inscricao) {
    if (!confirm(`Remover a inscrição de ${inscricao.nome}?`)) return
    const { error } = await supabase.from('inscricoes').delete().eq('id', inscricao.id)
    if (error) return alert(traduzirErro(error))
    carregar()
  }

  function alternar(id: string) {
    setSelecionadas((atual) => {
      const nova = new Set(atual)
      if (nova.has(id)) nova.delete(id)
      else nova.add(id)
      return nova
    })
  }

  const todasMarcadas = inscricoes.length > 0 && selecionadas.size === inscricoes.length

  async function registrar() {
    if (selecionadas.size === 0) return
    const ok = confirm(
      `Gerar o documento com ${selecionadas.size} atleta(s)?\n\nEles serão registrados na federação, vinculados ao ${clube.nome}, e as carteirinhas ficam prontas.`,
    )
    if (!ok) return

    setRegistrando(true)
    setErro('')
    const { data, error } = await supabase.rpc('registrar_lista', {
      p_inscricoes: [...selecionadas],
      p_observacoes: observacoes.trim() || null,
    })
    setRegistrando(false)
    if (error) return setErro(traduzirErro(error))

    const r = data as { lista_id: string | null; numero: number | null; registrados: number; ignorados: { nome: string; motivo: string }[] }
    let lista: Lista | null = null
    if (r.lista_id) {
      const { data: l } = await supabase.from('listas').select('*').eq('id', r.lista_id).single()
      lista = (l as Lista) || null
    }
    setResultado({ lista, registrados: r.registrados, ignorados: r.ignorados || [] })
    setSelecionadas(new Set())
    setObservacoes('')
    carregar()
    onRegistrado()
  }

  async function baixar(tipo: 'doc' | 'cart') {
    if (!resultado?.lista) return
    setBaixando(tipo)
    try {
      if (tipo === 'doc') await baixarDocumento(resultado.lista, clube)
      else await baixarCarteirinhasDaLista(resultado.lista)
    } catch (error) {
      alert('Erro ao gerar o PDF: ' + (error as Error).message)
    } finally {
      setBaixando('')
    }
  }

  const textoWhats = encodeURIComponent(
    `Fala, atleta! Preencha sua ficha para o ${clube.nome} fazer seu registro na Federação Mineira de Futebol 7 Society: ${link}`,
  )

  return (
    <div className="space-y-6">
      {/* RESULTADO DO DOCUMENTO GERADO */}
      {resultado && (
        <div className="bg-white border-2 border-green-200 rounded-3xl p-6 md:p-8 shadow-sm relative">
          <button onClick={() => setResultado(null)} className="absolute top-4 right-4 text-gray-400 hover:text-black" aria-label="Fechar">
            <X size={18} />
          </button>
          {resultado.registrados > 0 && resultado.lista ? (
            <>
              <div className="flex items-center gap-3 text-green-700">
                <CheckCircle2 size={24} />
                <h3 className="text-lg font-black uppercase italic tracking-tight">
                  Documento nº {String(resultado.lista.numero).padStart(5, '0')} gerado
                </h3>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                {resultado.registrados} atleta(s) registrado(s) na federação e vinculado(s) ao {clube.nome}. As carteirinhas já estão prontas.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mt-5">
                <button onClick={() => baixar('doc')} disabled={!!baixando} className="flex items-center justify-center gap-2 px-6 py-4 bg-black text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red transition-colors disabled:opacity-50">
                  {baixando === 'doc' ? <Loader2 className="animate-spin" size={14} /> : <FileCheck2 size={14} />} Baixar documento (PDF)
                </button>
                <button onClick={() => baixar('cart')} disabled={!!baixando} className="flex items-center justify-center gap-2 px-6 py-4 bg-fem-red text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-colors disabled:opacity-50">
                  {baixando === 'cart' ? <Loader2 className="animate-spin" size={14} /> : <IdCard size={14} />} Baixar carteirinhas (PDF)
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 text-amber-700">
              <AlertTriangle size={22} />
              <h3 className="text-base font-black uppercase italic tracking-tight">Nenhum atleta foi registrado</h3>
            </div>
          )}
          {resultado.ignorados.length > 0 && (
            <div className="mt-5 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
              <p className="font-bold mb-1">Ficaram de fora (já são de outro clube, precisa de transferência):</p>
              <p>{resultado.ignorados.map((i) => i.nome).join(', ')}</p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 [&>*]:min-w-0">
        {/* LINK DE INSCRIÇÃO */}
        <div className="bg-white border border-black/5 rounded-3xl p-5 md:p-8 shadow-sm min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <Link2 className="text-fem-red" size={20} />
            <h3 className="text-lg font-black uppercase italic tracking-tight">Link para os atletas</h3>
          </div>
          <p className="text-sm text-gray-500 mb-5">
            Mande no grupo do time. Cada atleta preenche os próprios dados e a ficha aparece aqui embaixo.
          </p>

          {clube.convite_ativo ? (
            <>
              <div className="flex items-center gap-2 bg-[#F4F4F5] rounded-2xl p-2 pl-4">
                <span className="flex-1 min-w-0 text-xs font-semibold text-gray-600 truncate">{link.replace(/^https?:\/\//, '')}</span>
                <button onClick={copiar} className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-fem-red transition-colors">
                  {copiado ? <CheckCircle2 size={14} /> : <Copy size={14} />} {copiado ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <a href={`https://wa.me/?text=${textoWhats}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2.5 bg-[#25D366] text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:opacity-90">
                  <MessageCircle size={14} /> Enviar no WhatsApp
                </a>
                <button onClick={() => configurarLink(true, true)} className="flex items-center gap-2 px-4 py-2.5 bg-[#F4F4F5] text-gray-600 rounded-xl text-[9px] font-black uppercase tracking-widest hover:text-black">
                  <RefreshCw size={14} /> Gerar link novo
                </button>
                <button onClick={() => configurarLink(false)} className="flex items-center gap-2 px-4 py-2.5 bg-[#F4F4F5] text-gray-600 rounded-xl text-[9px] font-black uppercase tracking-widest hover:text-red-700">
                  <X size={14} /> Desativar link
                </button>
              </div>
            </>
          ) : (
            <div className="bg-[#F4F4F5] rounded-2xl p-5 text-center">
              <p className="text-sm font-semibold text-gray-600 mb-3">O link de inscrição está desativado.</p>
              <button onClick={() => configurarLink(true)} className="px-5 py-3 bg-fem-red text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-colors">
                Ativar link
              </button>
            </div>
          )}
        </div>

        {/* CADASTRO DIRETO */}
        <div className="bg-white border border-black/5 rounded-3xl p-5 md:p-8 shadow-sm min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <UserPlus className="text-fem-red" size={20} />
            <h3 className="text-lg font-black uppercase italic tracking-tight">Cadastrar atleta</h3>
          </div>
          <p className="text-sm text-gray-500 mb-5">Tem os documentos em mãos? Preencha você mesmo, um atleta por vez.</p>
          {salvoAgora && !mostrarForm && (
            <p className="flex items-center gap-2 text-sm font-bold text-green-700 mb-4">
              <CheckCircle2 size={16} /> {salvoAgora} adicionado à lista.
            </p>
          )}
          {mostrarForm ? (
            <>
              <FormAtleta textoBotao="Adicionar à lista" onSalvar={salvarManual} />
              <button onClick={() => setMostrarForm(false)} className="mt-3 w-full py-3 text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-black">
                Fechar formulário
              </button>
            </>
          ) : (
            <button onClick={() => { setMostrarForm(true); setSalvoAgora('') }} className="w-full py-4 border-2 border-dashed border-black/10 hover:border-fem-red/40 rounded-2xl text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-fem-red transition-colors flex items-center justify-center gap-2">
              <UserPlus size={16} /> Abrir formulário
            </button>
          )}
        </div>
      </div>

      {/* LISTA DE INSCRIÇÕES PENDENTES */}
      <div className="bg-white border border-black/5 rounded-3xl shadow-sm overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 md:p-8 border-b border-black/5">
          <div>
            <div className="flex items-center gap-3">
              <Users className="text-fem-red" size={20} />
              <h3 className="text-lg font-black uppercase italic tracking-tight">Fichas aguardando envio ({inscricoes.length})</h3>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Marque os atletas e gere o documento. Na hora eles ganham registro na federação e carteirinha.
            </p>
          </div>
          <button
            onClick={registrar}
            disabled={selecionadas.size === 0 || registrando}
            className="shrink-0 flex items-center justify-center gap-2 px-6 py-4 bg-fem-red text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-colors shadow-lg shadow-fem-red/20 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-fem-red"
          >
            {registrando ? <Loader2 className="animate-spin" size={16} /> : <FileCheck2 size={16} />}
            Gerar documento ({selecionadas.size})
          </button>
        </div>

        {erro && (
          <p className="m-6 flex items-start gap-3 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-2xl p-4">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" /> {erro}
          </p>
        )}

        {carregando ? (
          <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>
        ) : inscricoes.length === 0 ? (
          <p className="p-12 text-center text-[11px] font-black uppercase tracking-[0.25em] text-gray-400">
            Nenhuma ficha aguardando. Mande o link ou cadastre um atleta.
          </p>
        ) : (
          <>
            <div className="px-6 md:px-8 py-4 border-b border-black/5">
              <label className="text-[10px] uppercase font-black text-gray-500 tracking-widest">Observações do documento (opcional)</label>
              <textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="Vai no campo OBSERVAÇÕES da ficha de inscrição. Ex: campeonato, categoria..."
                className="mt-2 w-full bg-[#F4F4F5] border border-transparent focus:border-fem-red/40 focus:bg-white p-3 rounded-xl outline-none text-sm font-semibold placeholder:text-gray-400 resize-none"
              />
            </div>
            <label className="flex items-center gap-3 px-6 md:px-8 py-3 bg-[#FAFAFA] border-b border-black/5 cursor-pointer">
              <input
                type="checkbox"
                checked={todasMarcadas}
                onChange={() => setSelecionadas(todasMarcadas ? new Set() : new Set(inscricoes.map((i) => i.id)))}
                className="w-4 h-4 accent-[#B31312]"
              />
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Marcar todos</span>
            </label>
            <ul className="divide-y divide-black/5">
              {inscricoes.map((i) => (
                <li key={i.id} className={`flex items-center gap-4 px-6 md:px-8 py-4 transition-colors ${selecionadas.has(i.id) ? 'bg-fem-red/[0.04]' : ''}`}>
                  <input type="checkbox" checked={selecionadas.has(i.id)} onChange={() => alternar(i.id)} className="w-4 h-4 shrink-0 accent-[#B31312]" aria-label={`Selecionar ${i.nome}`} />
                  <img src={i.foto_url} alt="" className="w-12 h-14 shrink-0 rounded-lg object-cover bg-gray-100" />
                  <div className="min-w-0 flex-1">
                    <p className="font-black uppercase italic text-sm truncate">{i.nome}</p>
                    <p className="text-[11px] text-gray-500 font-semibold">
                      CPF {formatCpf(i.cpf)} • Nasc. {formatData(i.data_nascimento)}
                    </p>
                  </div>
                  <span className={`hidden sm:inline-flex shrink-0 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${i.origem === 'link' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                    {i.origem === 'link' ? 'Pelo link' : 'Pelo clube'}
                  </span>
                  <button onClick={() => remover(i)} className="shrink-0 w-9 h-9 rounded-xl text-gray-400 hover:text-red-700 hover:bg-red-50 flex items-center justify-center" aria-label={`Remover ${i.nome}`}>
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
