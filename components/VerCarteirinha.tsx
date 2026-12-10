'use client'
import { useState } from 'react'
import Carteirinha from '@/components/Carteirinha'
import { AtletaCompleto } from '@/lib/clubes'
import { baixarCarteirinha, paraCarteirinha } from '@/lib/documentos'
import { Loader2, Printer, X } from 'lucide-react'

type Props = {
  atleta: AtletaCompleto
  clubeNome: string | null
  onFechar: () => void
}

// Janela com a carteirinha (frente/verso) e o botão do PDF
export default function VerCarteirinha({ atleta, clubeNome, onFechar }: Props) {
  const [lado, setLado] = useState<'frente' | 'verso'>('frente')
  const [gerando, setGerando] = useState(false)
  const dados = paraCarteirinha(atleta, clubeNome)

  async function pdf() {
    setGerando(true)
    try {
      await baixarCarteirinha(atleta, clubeNome)
    } catch (error) {
      alert('Erro ao gerar o PDF: ' + (error as Error).message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onFechar}>
      <div className="w-full max-w-2xl bg-[#0A0A0A] rounded-3xl p-5 md:p-7 border border-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex bg-white/5 border border-white/10 rounded-full p-1">
            {(['frente', 'verso'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLado(l)}
                className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-colors ${lado === l ? 'bg-fem-red text-white' : 'text-white/50 hover:text-white'}`}
              >
                {l}
              </button>
            ))}
          </div>
          <button onClick={onFechar} className="w-10 h-10 rounded-full bg-white/5 text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {lado === 'frente'
          ? <Carteirinha atleta={dados} fotoUrl={atleta.foto_url} />
          : <Carteirinha atleta={dados} fotoUrl={null} lado="verso" />}

        <button
          onClick={pdf}
          disabled={gerando}
          className="mt-5 w-full py-4 bg-fem-red text-white font-black uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all rounded-2xl text-[10px] flex items-center justify-center gap-3 disabled:opacity-60"
        >
          {gerando ? <Loader2 className="animate-spin" size={16} /> : <>Baixar PDF para impressão <Printer size={16} /></>}
        </button>
      </div>
    </div>
  )
}
