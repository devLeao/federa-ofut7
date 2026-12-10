'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatCpf, formatData, formatRegistro, onlyDigits } from '@/lib/atletas'
import { AtletaCompleto, formatTelefone } from '@/lib/clubes'
import { paraCarteirinha } from '@/lib/documentos'
import { gerarPdfCarteirinhas } from '@/components/Carteirinha'
import VerCarteirinha from '@/components/VerCarteirinha'
import { cardAdmin } from '@/components/admin/ui'
import { IdCard, Loader2, Printer, Search, Users } from 'lucide-react'

type Props = {
  clubeFiltro: string
  onClubeFiltro: (id: string) => void
  versao: number
}

export default function AtletasAdmin({ clubeFiltro, onClubeFiltro, versao }: Props) {
  const [atletas, setAtletas] = useState<AtletaCompleto[]>([])
  const [clubes, setClubes] = useState<{ id: string; nome: string }[]>([])
  const [carregando, setCarregando] = useState(true)
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<AtletaCompleto | null>(null)
  const [gerando, setGerando] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('atletas').select('*, clubes(nome)').order('registro'),
      supabase.from('clubes').select('id, nome').order('nome'),
    ]).then(([a, c]) => {
      setAtletas((a.data as AtletaCompleto[]) || [])
      setClubes((c.data as { id: string; nome: string }[]) || [])
      setCarregando(false)
    })
  }, [versao])

  const termo = busca.trim().toLowerCase().replace(/^#/, '')
  const termoDigitos = onlyDigits(termo)
  const filtrados = atletas.filter((a) => {
    if (clubeFiltro === 'sem' && a.clube_id) return false
    if (clubeFiltro && clubeFiltro !== 'sem' && a.clube_id !== clubeFiltro) return false
    if (!termo) return true
    return (
      a.nome.toLowerCase().includes(termo) ||
      formatRegistro(a.registro).includes(termo) ||
      (termoDigitos.length >= 3 && a.cpf.includes(termoDigitos))
    )
  })

  async function baixarTodas() {
    setGerando(true)
    try {
      // Cada carteirinha leva o nome do próprio clube
      await gerarPdfCarteirinhas(
        filtrados.map((a) => ({ atleta: paraCarteirinha(a, a.clubes?.nome || null), fotoUrl: a.foto_url })),
        'carteirinhas-fem7soc.pdf',
      )
    } catch (error) {
      alert('Erro ao gerar o PDF: ' + (error as Error).message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <div className={`${cardAdmin} overflow-hidden`}>
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 p-6 md:p-8 border-b border-white/5">
        <div className="flex items-center gap-3 flex-1">
          <Users className="text-fem-red" size={20} />
          <h2 className="text-sm font-black uppercase tracking-[0.2em]">Atletas registrados ({filtrados.length})</h2>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, registro ou CPF" className="w-full lg:w-60 bg-white/[0.03] border border-white/10 p-3 pl-11 rounded-xl outline-none text-sm font-semibold focus:border-fem-red" />
        </div>
        <select value={clubeFiltro} onChange={(e) => onClubeFiltro(e.target.value)} className="bg-white/[0.03] border border-white/10 p-3 rounded-xl outline-none text-sm font-semibold focus:border-fem-red">
          <option value="" className="bg-black">Todos os clubes</option>
          <option value="sem" className="bg-black">Sem clube</option>
          {clubes.map((c) => <option key={c.id} value={c.id} className="bg-black">{c.nome}</option>)}
        </select>
        <button onClick={baixarTodas} disabled={gerando || filtrados.length === 0} className="flex items-center justify-center gap-2 px-4 py-3 bg-white text-black rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red hover:text-white transition-colors disabled:opacity-40">
          {gerando ? <Loader2 className="animate-spin" size={14} /> : <Printer size={14} />} Carteirinhas
        </button>
      </div>

      {carregando ? (
        <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>
      ) : filtrados.length === 0 ? (
        <p className="text-gray-600 font-black uppercase text-[10px] tracking-[0.3em] py-12 text-center">Nenhum atleta encontrado</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[9px] font-black uppercase tracking-widest text-gray-500 text-left border-b border-white/5">
                <th className="px-6 py-3">Atleta</th>
                <th className="px-3 py-3">CPF</th>
                <th className="px-3 py-3">RG</th>
                <th className="px-3 py-3">Nascimento</th>
                <th className="px-3 py-3">Telefone</th>
                <th className="px-3 py-3">Clube</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtrados.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <img src={a.foto_url} alt="" className="w-9 h-11 rounded-md object-cover bg-white/5 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-black uppercase italic text-xs truncate max-w-[220px]">{a.nome}</p>
                        <p className="text-[10px] text-fem-red font-black">#{formatRegistro(a.registro)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-300 whitespace-nowrap">{formatCpf(a.cpf)}</td>
                  <td className="px-3 py-3 text-xs text-gray-300 whitespace-nowrap">{a.rg}</td>
                  <td className="px-3 py-3 text-xs text-gray-300 whitespace-nowrap">{formatData(a.data_nascimento)}</td>
                  <td className="px-3 py-3 text-xs text-gray-300 whitespace-nowrap">{a.telefone ? formatTelefone(a.telefone) : '—'}</td>
                  <td className="px-3 py-3 text-xs text-gray-300 whitespace-nowrap">{a.clubes?.nome || <span className="text-gray-600">Sem clube</span>}</td>
                  <td className="px-6 py-3 text-right">
                    <button onClick={() => setAberto(a)} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 text-[9px] font-black uppercase tracking-widest text-gray-300 hover:text-white hover:border-fem-red">
                      <IdCard size={13} /> Carteirinha
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {aberto && <VerCarteirinha atleta={aberto} clubeNome={aberto.clubes?.nome || null} onFechar={() => setAberto(null)} />}
    </div>
  )
}
