'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatMoeda } from '@/lib/clubes'
import { botaoAdmin, cardAdmin, inputAdmin, labelAdmin } from '@/components/admin/ui'
import { CheckCircle2, Loader2, Settings } from 'lucide-react'

export default function ConfigAdmin({ podeEditar }: { podeEditar: boolean }) {
  const [taxa, setTaxa] = useState('')
  const [chavePix, setChavePix] = useState('')
  const [favorecido, setFavorecido] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [ok, setOk] = useState(false)

  useEffect(() => {
    supabase.from('federacao_config').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
      if (data) {
        setTaxa(String(data.taxa_transferencia ?? ''))
        setChavePix(data.chave_pix || '')
        setFavorecido(data.favorecido_pix || '')
      }
      setCarregando(false)
    })
  }, [])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const valor = Number(taxa.replace(',', '.'))
    if (Number.isNaN(valor) || valor < 0) return alert('Informe um valor de taxa válido.')
    setSalvando(true)
    setOk(false)
    const { error } = await supabase
      .from('federacao_config')
      .update({ taxa_transferencia: valor, chave_pix: chavePix.trim() || null, favorecido_pix: favorecido.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', 1)
    setSalvando(false)
    if (error) return alert('Erro ao salvar: ' + error.message)
    setOk(true)
  }

  if (carregando) return <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>

  return (
    <form onSubmit={salvar} className={`${cardAdmin} p-8 max-w-xl space-y-6`}>
      <div className="flex items-center gap-3">
        <Settings className="text-fem-red" size={20} />
        <h2 className="text-sm font-black uppercase tracking-[0.2em]">Transferências: taxa e Pix</h2>
      </div>
      <p className="text-[11px] text-gray-500 -mt-3">
        Os clubes veem estes dados quando pedem uma transferência. Mudar a taxa não altera pedidos já feitos.
      </p>
      <div className="space-y-2">
        <label className={labelAdmin}>Taxa de transferência (R$)</label>
        <input disabled={!podeEditar} value={taxa} onChange={(e) => setTaxa(e.target.value.replace(/[^0-9.,]/g, ''))} inputMode="decimal" className={inputAdmin} placeholder="Ex: 50,00" />
        {taxa && <p className="text-[11px] text-gray-500 ml-1">{formatMoeda(Number(taxa.replace(',', '.')) || 0)}</p>}
      </div>
      <div className="space-y-2">
        <label className={labelAdmin}>Chave Pix</label>
        <input disabled={!podeEditar} value={chavePix} onChange={(e) => setChavePix(e.target.value)} className={inputAdmin} placeholder="CNPJ, e-mail, telefone ou chave aleatória" />
      </div>
      <div className="space-y-2">
        <label className={labelAdmin}>Nome do favorecido</label>
        <input disabled={!podeEditar} value={favorecido} onChange={(e) => setFavorecido(e.target.value)} className={inputAdmin} placeholder="Como aparece no banco" />
      </div>
      {ok && <p className="flex items-center gap-2 text-sm font-bold text-green-400"><CheckCircle2 size={16} /> Configuração salva.</p>}
      {podeEditar && (
        <button disabled={salvando} className={`w-full ${botaoAdmin}`}>
          {salvando ? <Loader2 className="animate-spin" size={18} /> : 'Salvar configuração'}
        </button>
      )}
    </form>
  )
}
