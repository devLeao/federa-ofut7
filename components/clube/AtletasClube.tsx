'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatData, formatRegistro } from '@/lib/atletas'
import { AtletaCompleto, Clube, Lista } from '@/lib/clubes'
import { baixarCarteirinhas, baixarCarteirinhasDaLista, baixarDocumento } from '@/lib/documentos'
import VerCarteirinha from '@/components/VerCarteirinha'
import { FileText, IdCard, Loader2, Printer, Search, Users } from 'lucide-react'

type Props = { clube: Clube; versao: number }

export function AtletasClube({ clube, versao }: Props) {
  const [atletas, setAtletas] = useState<AtletaCompleto[]>([])
  const [carregando, setCarregando] = useState(true)
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<AtletaCompleto | null>(null)
  const [gerando, setGerando] = useState(false)

  const carregar = useCallback(async () => {
    const { data } = await supabase
      .from('atletas')
      .select('*')
      .eq('clube_id', clube.id)
      .order('nome')
    setAtletas((data as AtletaCompleto[]) || [])
    setCarregando(false)
  }, [clube.id])

  useEffect(() => {
    carregar()
  }, [carregar, versao])

  const termo = busca.trim().toLowerCase().replace(/^#/, '')
  const filtrados = atletas.filter(
    (a) => !termo || a.nome.toLowerCase().includes(termo) || formatRegistro(a.registro).includes(termo),
  )

  async function baixarTodas() {
    setGerando(true)
    try {
      await baixarCarteirinhas(filtrados, clube.nome, clube.nome)
    } catch (error) {
      alert('Erro ao gerar o PDF: ' + (error as Error).message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <div className="bg-white border border-black/5 rounded-3xl shadow-sm overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center gap-4 p-6 md:p-8 border-b border-black/5">
        <div className="flex items-center gap-3 flex-1">
          <Users className="text-fem-red" size={20} />
          <h3 className="text-lg font-black uppercase italic tracking-tight">Atletas registrados ({atletas.length})</h3>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome ou registro" className="w-full md:w-64 bg-[#F4F4F5] p-3 pl-11 rounded-xl outline-none text-sm font-semibold focus:bg-white border border-transparent focus:border-fem-red/40" />
        </div>
        <button onClick={baixarTodas} disabled={gerando || filtrados.length === 0} className="flex items-center justify-center gap-2 px-5 py-3 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red transition-colors disabled:opacity-40">
          {gerando ? <Loader2 className="animate-spin" size={14} /> : <Printer size={14} />} Carteirinhas ({filtrados.length})
        </button>
      </div>

      {carregando ? (
        <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>
      ) : filtrados.length === 0 ? (
        <p className="p-12 text-center text-[11px] font-black uppercase tracking-[0.25em] text-gray-400">
          {termo ? 'Nenhum atleta encontrado' : 'Nenhum atleta registrado ainda. Gere um documento na aba Inscrições.'}
        </p>
      ) : (
        <ul className="divide-y divide-black/5">
          {filtrados.map((a) => (
            <li key={a.id} className="flex items-center gap-4 px-6 md:px-8 py-4">
              <img src={a.foto_url} alt="" className="w-12 h-14 shrink-0 rounded-lg object-cover bg-gray-100" />
              <div className="min-w-0 flex-1">
                <p className="font-black uppercase italic text-sm truncate">{a.nome}</p>
                <p className="text-[11px] text-gray-500 font-semibold">
                  Registro <span className="text-fem-red font-black">#{formatRegistro(a.registro)}</span> • Nasc. {formatData(a.data_nascimento)}
                </p>
              </div>
              <button onClick={() => setAberto(a)} className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-[#F4F4F5] hover:bg-fem-red hover:text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors">
                <IdCard size={14} /> <span className="hidden sm:inline">Carteirinha</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {aberto && <VerCarteirinha atleta={aberto} clubeNome={clube.nome} onFechar={() => setAberto(null)} />}
    </div>
  )
}

export function DocumentosClube({ clube, versao }: Props) {
  const [listas, setListas] = useState<Lista[]>([])
  const [carregando, setCarregando] = useState(true)
  const [baixando, setBaixando] = useState('')

  useEffect(() => {
    supabase
      .from('listas')
      .select('*')
      .eq('clube_id', clube.id)
      .order('numero', { ascending: false })
      .then(({ data }) => {
        setListas((data as Lista[]) || [])
        setCarregando(false)
      })
  }, [clube.id, versao])

  async function baixar(lista: Lista, tipo: 'doc' | 'cart') {
    setBaixando(lista.id + tipo)
    try {
      if (tipo === 'doc') await baixarDocumento(lista, clube.nome, clube.responsavel_nome)
      else await baixarCarteirinhasDaLista(lista, clube.nome)
    } catch (error) {
      alert('Erro ao gerar o PDF: ' + (error as Error).message)
    } finally {
      setBaixando('')
    }
  }

  return (
    <div className="bg-white border border-black/5 rounded-3xl shadow-sm overflow-hidden">
      <div className="p-6 md:p-8 border-b border-black/5">
        <div className="flex items-center gap-3">
          <FileText className="text-fem-red" size={20} />
          <h3 className="text-lg font-black uppercase italic tracking-tight">Documentos enviados ({listas.length})</h3>
        </div>
        <p className="text-sm text-gray-500 mt-1">Cada documento é a lista de atletas que o clube vinculou de uma vez. Os atletas transferidos depois não aparecem mais aqui.</p>
      </div>

      {carregando ? (
        <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>
      ) : listas.length === 0 ? (
        <p className="p-12 text-center text-[11px] font-black uppercase tracking-[0.25em] text-gray-400">Nenhum documento gerado ainda</p>
      ) : (
        <ul className="divide-y divide-black/5">
          {listas.map((l) => (
            <li key={l.id} className="flex flex-col sm:flex-row sm:items-center gap-4 px-6 md:px-8 py-5">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-12 h-12 shrink-0 rounded-2xl bg-fem-red/10 text-fem-red flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div>
                  <p className="font-black uppercase italic text-sm">Documento nº {String(l.numero).padStart(5, '0')}</p>
                  <p className="text-[11px] text-gray-500 font-semibold">
                    {new Date(l.created_at).toLocaleDateString('pt-BR')} • {l.total} atleta(s)
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => baixar(l, 'doc')} disabled={!!baixando} className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-fem-red transition-colors disabled:opacity-50">
                  {baixando === l.id + 'doc' ? <Loader2 className="animate-spin" size={14} /> : <FileText size={14} />} Documento
                </button>
                <button onClick={() => baixar(l, 'cart')} disabled={!!baixando} className="flex items-center gap-2 px-4 py-2.5 bg-[#F4F4F5] rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-fem-red hover:text-white transition-colors disabled:opacity-50">
                  {baixando === l.id + 'cart' ? <Loader2 className="animate-spin" size={14} /> : <IdCard size={14} />} Carteirinhas
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
