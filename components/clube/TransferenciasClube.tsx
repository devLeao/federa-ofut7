'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatCpf, formatRegistro, isValidCpf, onlyDigits } from '@/lib/atletas'
import { Clube, ConfigFederacao, formatMoeda, statusTransferencia, Transferencia, traduzirErro } from '@/lib/clubes'
import { inputClass, labelClass } from '@/components/FormAtleta'
import { AlertTriangle, ArrowRightLeft, Copy, Loader2, Receipt, Search, Upload, X } from 'lucide-react'

type Props = {
  clube: Clube
  config: ConfigFederacao | null
}

type AtletaBusca = { nome: string; registro: number; foto_url: string; clube_nome: string | null; mesmo_clube: boolean }

export default function TransferenciasClube({ clube, config }: Props) {
  const [cpf, setCpf] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [encontrado, setEncontrado] = useState<AtletaBusca | null>(null)
  const [erro, setErro] = useState('')
  const [solicitando, setSolicitando] = useState(false)
  const [lista, setLista] = useState<Transferencia[]>([])
  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState('')

  const carregar = useCallback(async () => {
    const { data } = await supabase.rpc('listar_transferencias')
    setLista((data as Transferencia[]) || [])
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function buscar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setEncontrado(null)
    if (!isValidCpf(cpf)) return setErro('CPF inválido. Confira os números.')
    setBuscando(true)
    const { data, error } = await supabase.rpc('buscar_atleta_transferencia', { p_cpf: onlyDigits(cpf) })
    setBuscando(false)
    if (error) return setErro(traduzirErro(error))
    const atleta = ((data as AtletaBusca[]) || [])[0]
    if (!atleta) return setErro('Nenhum atleta registrado na federação com este CPF. Se ele ainda não tem registro, é só inscrever normalmente.')
    setEncontrado(atleta)
  }

  async function solicitar() {
    if (!encontrado) return
    if (!confirm(`Pedir a transferência de ${encontrado.nome} para o ${clube.nome}? Será cobrada a taxa de ${formatMoeda(config?.taxa_transferencia || 0)}.`)) return
    setSolicitando(true)
    const { error } = await supabase.rpc('solicitar_transferencia', { p_cpf: onlyDigits(cpf) })
    setSolicitando(false)
    if (error) return setErro(traduzirErro(error))
    setEncontrado(null)
    setCpf('')
    carregar()
  }

  async function enviarComprovante(t: Transferencia, file: File | undefined) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) return alert('O comprovante deve ter no máximo 5MB.')
    setEnviando(t.id)
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${clube.id}/${t.id}-${Date.now()}.${ext}`
      const { error: upErr } = await supabase.storage.from('comprovantes').upload(path, file, { contentType: file.type })
      if (upErr) throw upErr
      const { error } = await supabase.rpc('enviar_comprovante', { p_transferencia: t.id, p_path: path })
      if (error) throw error
      carregar()
    } catch (error) {
      alert(traduzirErro(error))
    } finally {
      setEnviando('')
    }
  }

  async function cancelar(t: Transferencia) {
    if (!confirm(`Cancelar o pedido de transferência de ${t.atleta_nome}?`)) return
    const { error } = await supabase.rpc('cancelar_transferencia', { p_transferencia: t.id })
    if (error) return alert(traduzirErro(error))
    carregar()
  }

  function copiarPix() {
    if (config?.chave_pix) navigator.clipboard.writeText(config.chave_pix).catch(() => prompt('Chave Pix:', config.chave_pix || ''))
  }

  return (
    <div className="space-y-6">
      {/* PEDIR TRANSFERÊNCIA */}
      <div className="bg-white border border-black/5 rounded-3xl p-5 md:p-8 shadow-sm min-w-0">
        <div className="flex items-center gap-3 mb-2">
          <ArrowRightLeft className="text-fem-red" size={20} />
          <h3 className="text-lg font-black uppercase italic tracking-tight">Pedir transferência</h3>
        </div>
        <p className="text-sm text-gray-500 mb-5">
          Para trazer um atleta que já é registrado por outro clube. Taxa atual:{' '}
          <strong className="text-black">{formatMoeda(config?.taxa_transferencia || 0)}</strong>, paga via Pix. A federação confere o comprovante e aprova.
        </p>

        <form onSubmit={buscar} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <label className={labelClass}>CPF do atleta</label>
            <input value={cpf} onChange={(e) => { setCpf(formatCpf(e.target.value)); setEncontrado(null) }} inputMode="numeric" placeholder="000.000.000-00" className={inputClass} />
          </div>
          <button disabled={buscando} className="sm:self-end flex items-center justify-center gap-2 px-6 py-4 bg-black text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red transition-colors disabled:opacity-50">
            {buscando ? <Loader2 className="animate-spin" size={14} /> : <Search size={14} />} Buscar
          </button>
        </form>

        {erro && (
          <p className="mt-4 flex items-start gap-3 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-2xl p-4">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" /> {erro}
          </p>
        )}

        {encontrado && (
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-4 bg-[#F4F4F5] rounded-2xl p-4">
            <img src={encontrado.foto_url} alt="" className="w-14 h-16 rounded-lg object-cover bg-gray-200" />
            <div className="flex-1">
              <p className="font-black uppercase italic">{encontrado.nome}</p>
              <p className="text-[11px] text-gray-500 font-semibold">
                #{formatRegistro(encontrado.registro)} • Clube atual: {encontrado.clube_nome || 'sem clube'}
              </p>
            </div>
            {encontrado.mesmo_clube ? (
              <span className="text-[10px] font-black uppercase tracking-widest text-green-700">Já é do seu clube</span>
            ) : !encontrado.clube_nome ? (
              <span className="text-[11px] font-semibold text-gray-600 max-w-[220px]">Sem clube: inscreva normalmente, sem taxa.</span>
            ) : (
              <button onClick={solicitar} disabled={solicitando} className="flex items-center justify-center gap-2 px-5 py-3 bg-fem-red text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-colors disabled:opacity-50">
                {solicitando ? <Loader2 className="animate-spin" size={14} /> : <ArrowRightLeft size={14} />} Pedir transferência
              </button>
            )}
          </div>
        )}
      </div>

      {/* LISTA */}
      <div className="bg-white border border-black/5 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-6 md:p-8 border-b border-black/5">
          <h3 className="text-lg font-black uppercase italic tracking-tight">Pedidos de transferência</h3>
        </div>
        {carregando ? (
          <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>
        ) : lista.length === 0 ? (
          <p className="p-12 text-center text-[11px] font-black uppercase tracking-[0.25em] text-gray-400">Nenhuma transferência</p>
        ) : (
          <ul className="divide-y divide-black/5">
            {lista.map((t) => {
              const st = statusTransferencia[t.status]
              const aberta = t.status === 'aguardando_pagamento' || t.status === 'em_analise'
              return (
                <li key={t.id} className="px-6 md:px-8 py-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <img src={t.atleta_foto} alt="" className="w-12 h-14 shrink-0 rounded-lg object-cover bg-gray-100" />
                    <div className="flex-1 min-w-0">
                      <p className="font-black uppercase italic text-sm truncate">{t.atleta_nome}</p>
                      <p className="text-[11px] text-gray-500 font-semibold">
                        {t.origem_nome || 'Sem clube'} → {t.destino_nome} • {formatMoeda(t.valor)} • {new Date(t.created_at).toLocaleDateString('pt-BR')}
                      </p>
                      {!t.sou_destino && <p className="text-[11px] text-amber-700 font-bold mt-1">Atleta saindo do seu clube</p>}
                    </div>
                    <span className={`self-start sm:self-center shrink-0 px-3 py-1.5 rounded-full border text-[9px] font-black uppercase tracking-widest ${st.cor}`}>{st.label}</span>
                  </div>

                  {t.motivo && <p className="text-xs text-gray-600 bg-[#F4F4F5] rounded-xl p-3"><strong>Observação da federação:</strong> {t.motivo}</p>}

                  {t.sou_destino && aberta && (
                    <div className="bg-[#FAFAFA] border border-black/5 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center gap-4">
                      <div className="flex-1 min-w-0 text-sm">
                        {config?.chave_pix ? (
                          <>
                            <p className="font-bold">Pague {formatMoeda(t.valor)} no Pix:</p>
                            <p className="flex items-center gap-2 mt-1">
                              <span className="font-mono text-xs bg-white border border-black/10 rounded-lg px-2 py-1 break-all">{config.chave_pix}</span>
                              <button onClick={copiarPix} className="text-gray-500 hover:text-fem-red" aria-label="Copiar chave Pix"><Copy size={14} /></button>
                            </p>
                            {config.favorecido_pix && <p className="text-[11px] text-gray-500 mt-1">Favorecido: {config.favorecido_pix}</p>}
                          </>
                        ) : (
                          <p className="text-gray-600">A federação ainda não cadastrou a chave Pix. Fale com a federação para pagar.</p>
                        )}
                        {t.status === 'em_analise' && <p className="text-[11px] text-blue-700 font-bold mt-2">Comprovante enviado. Aguarde a federação conferir.</p>}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <label className="relative flex items-center gap-2 px-4 py-3 bg-fem-red text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-black transition-colors cursor-pointer">
                          {enviando === t.id ? <Loader2 className="animate-spin" size={14} /> : t.status === 'em_analise' ? <Receipt size={14} /> : <Upload size={14} />}
                          {t.status === 'em_analise' ? 'Trocar comprovante' : 'Enviar comprovante'}
                          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={!!enviando} onChange={(e) => enviarComprovante(t, e.target.files?.[0])} className="absolute inset-0 opacity-0 cursor-pointer" />
                        </label>
                        <button onClick={() => cancelar(t)} className="flex items-center gap-2 px-4 py-3 bg-white border border-black/10 rounded-xl text-[9px] font-black uppercase tracking-widest text-gray-500 hover:text-red-700">
                          <X size={14} /> Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
