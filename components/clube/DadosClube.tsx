'use client'
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatCpf, isValidCpf, onlyDigits } from '@/lib/atletas'
import { Clube, formatTelefone, traduzirErro } from '@/lib/clubes'
import { inputClass, labelClass } from '@/components/FormAtleta'
import { AlertTriangle, CheckCircle2, Loader2, Save, Shield, Upload } from 'lucide-react'

type Props = {
  clube: Clube
  onSalvo: () => void
}

export default function DadosClube({ clube, onSalvo }: Props) {
  const [nome, setNome] = useState(clube.nome)
  const [cidade, setCidade] = useState(clube.cidade || '')
  const [endereco, setEndereco] = useState(clube.endereco || '')
  const [escudoUrl, setEscudoUrl] = useState(clube.escudo_url || '')
  const [respNome, setRespNome] = useState(clube.responsavel_nome || '')
  const [respCpf, setRespCpf] = useState(clube.responsavel_cpf ? formatCpf(clube.responsavel_cpf) : '')
  const [respTelefone, setRespTelefone] = useState(clube.responsavel_telefone ? formatTelefone(clube.responsavel_telefone) : '')
  const [respEmail, setRespEmail] = useState(clube.responsavel_email || '')
  const [enviandoEscudo, setEnviandoEscudo] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState(false)

  async function enviarEscudo(file: File | undefined) {
    setErro('')
    if (!file) return
    if (!file.type.startsWith('image/')) return setErro('O escudo precisa ser uma imagem (PNG, JPG ou WEBP).')
    if (file.size > 2 * 1024 * 1024) return setErro('O escudo deve ter no máximo 2MB.')
    setEnviandoEscudo(true)
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
      const path = `${clube.id}/${Date.now()}.${ext}`
      const { error } = await supabase.storage.from('escudos').upload(path, file, { contentType: file.type })
      if (error) throw error
      setEscudoUrl(supabase.storage.from('escudos').getPublicUrl(path).data.publicUrl)
    } catch (error) {
      setErro(traduzirErro(error))
    } finally {
      setEnviandoEscudo(false)
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOk(false)
    if (nome.trim().length < 2) return setErro('Informe o nome do clube.')
    if (respCpf && !isValidCpf(respCpf)) return setErro('CPF do responsável inválido.')

    setSalvando(true)
    const { error } = await supabase.rpc('atualizar_meu_clube', {
      p_nome: nome,
      p_cidade: cidade,
      p_endereco: endereco,
      p_escudo_url: escudoUrl,
      p_responsavel_nome: respNome,
      p_responsavel_cpf: onlyDigits(respCpf),
      p_responsavel_telefone: onlyDigits(respTelefone),
      p_responsavel_email: respEmail,
    })
    setSalvando(false)
    if (error) return setErro(traduzirErro(error))
    setOk(true)
    onSalvo()
  }

  return (
    <form onSubmit={salvar} className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start [&>*]:min-w-0">
      <div className="bg-white border border-black/5 rounded-3xl p-6 text-center shadow-sm">
        <div className="w-36 h-36 mx-auto rounded-3xl bg-[#F4F4F5] border border-black/5 flex items-center justify-center overflow-hidden">
          {escudoUrl ? <img src={escudoUrl} alt="Escudo" className="w-full h-full object-contain p-3" /> : <Shield className="text-gray-300" size={56} />}
        </div>
        <label className="relative mt-5 inline-flex items-center gap-2 px-5 py-3 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red transition-colors cursor-pointer">
          {enviandoEscudo ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />}
          {escudoUrl ? 'Trocar escudo' : 'Enviar escudo'}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => enviarEscudo(e.target.files?.[0])} className="absolute inset-0 opacity-0 cursor-pointer" />
        </label>
        <p className="text-[11px] text-gray-400 mt-3">PNG com fundo transparente fica melhor. Até 2MB.</p>
      </div>

      <div className="bg-white border border-black/5 rounded-3xl p-5 md:p-8 shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-black uppercase italic tracking-tight">Informações do clube</h3>
          <p className="text-xs text-gray-500 mt-1">Nome, cidade e escudo aparecem na página pública. O endereço vai só na ficha de inscrição.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 [&>*]:min-w-0">
          <div className="flex flex-col gap-2">
            <label className={labelClass}>Nome do clube</label>
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} className={inputClass} />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass}>Cidade</label>
            <input value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={60} placeholder="Ex: Belo Horizonte" className={inputClass} />
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <label className={labelClass}>Endereço (sede ou campo)</label>
            <input value={endereco} onChange={(e) => setEndereco(e.target.value)} maxLength={150} placeholder="Rua, número, bairro" className={inputClass} />
          </div>
        </div>

        <div className="pt-2">
          <h3 className="text-lg font-black uppercase italic tracking-tight">Responsável</h3>
          <p className="text-xs text-gray-500 mt-1">Só a federação vê estes dados.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 [&>*]:min-w-0">
          <div className="flex flex-col gap-2">
            <label className={labelClass}>Nome completo</label>
            <input value={respNome} onChange={(e) => setRespNome(e.target.value)} maxLength={60} className={inputClass} />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass}>CPF</label>
            <input value={respCpf} onChange={(e) => setRespCpf(formatCpf(e.target.value))} inputMode="numeric" placeholder="000.000.000-00" className={inputClass} />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass}>Telefone / WhatsApp</label>
            <input value={respTelefone} onChange={(e) => setRespTelefone(formatTelefone(e.target.value))} inputMode="tel" placeholder="(31) 99999-9999" className={inputClass} />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass}>E-mail de contato</label>
            <input value={respEmail} onChange={(e) => setRespEmail(e.target.value)} type="email" className={inputClass} />
          </div>
        </div>

        {erro && (
          <p className="flex items-start gap-3 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-2xl p-4">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" /> {erro}
          </p>
        )}
        {ok && (
          <p className="flex items-center gap-3 text-sm font-bold text-green-700 bg-green-50 border border-green-200 rounded-2xl p-4">
            <CheckCircle2 size={18} /> Dados salvos.
          </p>
        )}

        <button disabled={salvando || enviandoEscudo} className="w-full md:w-auto px-8 py-4 bg-fem-red text-white font-black uppercase tracking-[0.2em] hover:bg-black transition-all rounded-2xl text-[11px] flex items-center justify-center gap-3 disabled:opacity-50">
          {salvando ? <Loader2 className="animate-spin" size={16} /> : <>Salvar dados <Save size={16} /></>}
        </button>
      </div>
    </form>
  )
}
