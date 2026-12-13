'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatRegistro } from '@/lib/atletas'
import { formatMoeda, StatusTransferencia, statusTransferencia, Transferencia, traduzirErro } from '@/lib/clubes'
import { cardAdmin } from '@/components/admin/ui'
import { ArrowRightLeft, Check, Loader2, Receipt, X } from 'lucide-react'

type Filtro = 'abertas' | 'todas'

export default function TransferenciasAdmin({ podeDecidir, onMudou }: { podeDecidir: boolean; onMudou: () => void }) {
  const [lista, setLista] = useState<Transferencia[]>([])
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState<Filtro>('abertas')
  const [processando, setProcessando] = useState('')

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.rpc('listar_transferencias')
    if (error) alert(traduzirErro(error))
    setLista((data as Transferencia[]) || [])
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const abertas: StatusTransferencia[] = ['aguardando_pagamento', 'em_analise']
  const visiveis = filtro === 'abertas' ? lista.filter((t) => abertas.includes(t.status)) : lista

  async function verComprovante(t: Transferencia) {
    if (!t.comprovante_path) return
    const { data, error } = await supabase.storage.from('comprovantes').createSignedUrl(t.comprovante_path, 300)
    if (error || !data) return alert('Não foi possível abrir o comprovante: ' + (error?.message || ''))
    window.open(data.signedUrl, '_blank', 'noopener')
  }

  async function decidir(t: Transferencia, aprovar: boolean) {
    let motivo: string | null = null
    if (aprovar) {
      const semComprovante = !t.comprovante_path ? '\n\nATENÇÃO: o clube ainda não enviou comprovante.' : ''
      if (!confirm(`Aprovar a transferência de ${t.atleta_nome} para o ${t.destino_nome}?${semComprovante}`)) return
    } else {
      motivo = prompt(`Motivo da recusa (o clube vai ver):`, 'Pagamento não identificado')
      if (motivo === null) return
    }
    setProcessando(t.id)
    const { error } = await supabase.rpc('decidir_transferencia', { p_transferencia: t.id, p_aprovar: aprovar, p_motivo: motivo })
    setProcessando('')
    if (error) return alert(traduzirErro(error))
    carregar()
    onMudou()
  }

  return (
    <div className={`${cardAdmin} p-6 md:p-8`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <ArrowRightLeft className="text-fem-red" size={20} />
          <h2 className="text-sm font-black uppercase tracking-[0.2em]">Transferências</h2>
        </div>
        <div className="flex bg-white/5 border border-white/10 rounded-full p-1">
          {(['abertas', 'todas'] as const).map((f) => (
            <button key={f} onClick={() => setFiltro(f)} className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${filtro === f ? 'bg-fem-red text-white' : 'text-white/50 hover:text-white'}`}>
              {f === 'abertas' ? `Em aberto (${lista.filter((t) => abertas.includes(t.status)).length})` : 'Todas'}
            </button>
          ))}
        </div>
      </div>

      {carregando ? (
        <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>
      ) : visiveis.length === 0 ? (
        <p className="text-gray-600 font-black uppercase text-[10px] tracking-[0.3em] py-10 text-center">Nenhuma transferência {filtro === 'abertas' ? 'em aberto' : ''}</p>
      ) : (
        <ul className="space-y-3">
          {visiveis.map((t) => {
            const st = statusTransferencia[t.status]
            const aberta = abertas.includes(t.status)
            return (
              <li key={t.id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col lg:flex-row lg:items-center gap-4">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <img src={t.atleta_foto} alt="" className="w-12 h-14 shrink-0 rounded-lg object-cover bg-white/5" />
                  <div className="min-w-0">
                    <p className="font-black uppercase italic text-sm truncate">{t.atleta_nome} <span className="text-fem-red not-italic">#{formatRegistro(t.atleta_registro)}</span></p>
                    <p className="text-[11px] text-gray-400 font-semibold">
                      {t.origem_nome || 'Sem clube'} → <span className="text-white">{t.destino_nome}</span>
                    </p>
                    <p className="text-[10px] text-gray-500">
                      {formatMoeda(t.valor)} • pedido em {new Date(t.created_at).toLocaleDateString('pt-BR')}
                      {t.motivo ? ` • ${t.motivo}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-3 py-1.5 rounded-full border text-[9px] font-black uppercase tracking-widest ${st.cor}`}>{st.label}</span>
                  {t.comprovante_path && (
                    <button onClick={() => verComprovante(t)} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 text-[9px] font-black uppercase tracking-widest text-gray-300 hover:text-white hover:border-white/30">
                      <Receipt size={13} /> Comprovante
                    </button>
                  )}
                  {podeDecidir && aberta && (
                    <>
                      <button disabled={!!processando} onClick={() => decidir(t, true)} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-green-600 text-white text-[9px] font-black uppercase tracking-widest hover:bg-green-500 disabled:opacity-50">
                        {processando === t.id ? <Loader2 className="animate-spin" size={13} /> : <Check size={13} />} Aprovar
                      </button>
                      <button disabled={!!processando} onClick={() => decidir(t, false)} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-red-500/40 text-red-400 text-[9px] font-black uppercase tracking-widest hover:bg-red-500/10 disabled:opacity-50">
                        <X size={13} /> Recusar
                      </button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
