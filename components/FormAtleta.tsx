'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatCpf, isValidCpf, onlyDigits } from '@/lib/atletas'
import { formatTelefone, traduzirErro } from '@/lib/clubes'
import { AlertTriangle, Camera, Loader2, Send } from 'lucide-react'

const MAX_FOTO = 5 * 1024 * 1024
export const labelClass = 'text-[10px] uppercase font-black text-gray-500 tracking-widest ml-1'
export const inputClass =
  'w-full bg-[#F4F4F5] border border-transparent focus:border-fem-red/40 focus:bg-white p-4 rounded-2xl outline-none transition-all text-sm font-semibold placeholder:text-gray-400 disabled:opacity-60'

export type DadosAtleta = {
  nome: string
  rg: string
  cpf: string
  dataNascimento: string
  telefone: string
  fotoUrl: string
}

type Props = {
  textoBotao: string
  // Recebe os dados com a foto já enviada. Se der erro, é só lançar.
  onSalvar: (dados: DadosAtleta) => Promise<void>
}

export default function FormAtleta({ textoBotao, onSalvar }: Props) {
  const [nome, setNome] = useState('')
  const [rg, setRg] = useState('')
  const [cpf, setCpf] = useState('')
  const [dataNascimento, setDataNascimento] = useState('')
  const [telefone, setTelefone] = useState('')
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  const hoje = new Date().toLocaleDateString('sv-SE')

  useEffect(() => {
    return () => {
      if (fotoPreview) URL.revokeObjectURL(fotoPreview)
    }
  }, [fotoPreview])

  function handleFoto(file: File | undefined) {
    setErro('')
    if (!file) return
    if (!file.type.startsWith('image/')) return setErro('A foto precisa ser uma imagem (JPG, PNG ou WEBP).')
    if (file.size > MAX_FOTO) return setErro('A foto deve ter no máximo 5MB.')
    setFoto(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  function validar() {
    if (nome.trim().split(/\s+/).length < 2) return 'Informe o nome completo do atleta.'
    if (rg.trim().length < 4) return 'Informe um RG válido.'
    if (!isValidCpf(cpf)) return 'CPF inválido. Confira os números.'
    if (!dataNascimento || dataNascimento > hoje) return 'Informe uma data de nascimento válida.'
    if (onlyDigits(telefone).length < 10) return 'Informe o telefone do atleta com DDD.'
    if (!foto) return 'A foto do atleta é obrigatória.'
    return ''
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const msg = validar()
    if (msg) return setErro(msg)
    setErro('')
    setLoading(true)

    try {
      const ext = foto!.name.split('.').pop()?.toLowerCase() || 'jpg'
      const fileName = `inscricoes/${onlyDigits(cpf)}-${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('atletas')
        .upload(fileName, foto!, { contentType: foto!.type })
      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage.from('atletas').getPublicUrl(fileName)

      await onSalvar({
        nome: nome.trim(),
        rg: rg.trim(),
        cpf: onlyDigits(cpf),
        dataNascimento,
        telefone: onlyDigits(telefone),
        fotoUrl: publicUrl,
      })

      setNome(''); setRg(''); setCpf(''); setDataNascimento(''); setTelefone('')
      setFoto(null); setFotoPreview(null)
    } catch (error) {
      setErro(traduzirErro(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-col gap-2 min-w-0">
        <label className={labelClass}>Nome completo</label>
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} type="text" placeholder="Nome igual ao documento" className={inputClass} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 [&>*]:min-w-0">
        <div className="flex flex-col gap-2">
          <label className={labelClass}>RG</label>
          <input value={rg} onChange={(e) => setRg(e.target.value.toUpperCase())} maxLength={20} type="text" placeholder="Ex: MG-12.345.678" className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass}>CPF</label>
          <input value={cpf} onChange={(e) => setCpf(formatCpf(e.target.value))} inputMode="numeric" type="text" placeholder="000.000.000-00" className={inputClass} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 [&>*]:min-w-0">
        <div className="flex flex-col gap-2">
          <label className={labelClass}>Data de nascimento</label>
          <input value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} max={hoje} type="date" className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass}>Telefone / WhatsApp</label>
          <input value={telefone} onChange={(e) => setTelefone(formatTelefone(e.target.value))} inputMode="tel" type="text" placeholder="(31) 99999-9999" className={inputClass} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className={labelClass}>Foto 3x4 do atleta</label>
        <div className={`relative border-2 border-dashed rounded-2xl p-5 transition-all flex items-center gap-5 ${foto ? 'border-fem-red/40 bg-fem-red/[0.03]' : 'border-black/10 hover:border-fem-red/40 hover:bg-fem-red/[0.02]'}`}>
          <div className="w-20 h-24 shrink-0 rounded-xl overflow-hidden bg-[#F4F4F5] flex items-center justify-center text-fem-red">
            {fotoPreview ? <img src={fotoPreview} alt="Foto do atleta" className="w-full h-full object-cover" /> : <Camera size={26} />}
          </div>
          <div className="min-w-0">
            <h4 className="text-base font-black uppercase italic">{foto ? 'Foto selecionada' : 'Enviar foto *'}</h4>
            <p className="text-gray-500 text-xs leading-relaxed mt-1">
              {foto ? 'Toque para trocar a foto' : 'Rosto de frente, fundo claro. JPG, PNG ou WEBP, até 5MB.'}
            </p>
          </div>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handleFoto(e.target.files?.[0])} className="absolute inset-0 opacity-0 cursor-pointer" />
        </div>
      </div>

      {erro && (
        <p className="flex items-start gap-3 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-2xl p-4">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" /> {erro}
        </p>
      )}

      <button
        disabled={loading}
        type="submit"
        className="w-full py-5 bg-fem-red text-white font-black uppercase tracking-[0.2em] hover:bg-black transition-all rounded-2xl shadow-xl shadow-fem-red/20 text-[11px] flex items-center justify-center gap-3 disabled:opacity-50"
      >
        {loading ? <Loader2 className="animate-spin" size={18} /> : <>{textoBotao} <Send size={16} /></>}
      </button>

      <style jsx global>{`
        input[type="date"]::-webkit-calendar-picker-indicator { opacity: 0.4; cursor: pointer; }
      `}</style>
    </form>
  )
}
