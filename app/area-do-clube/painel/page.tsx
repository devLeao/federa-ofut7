'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { destinoDoPerfil, getPerfilLogado, Perfil } from '@/lib/perfil'
import { Clube, ConfigFederacao } from '@/lib/clubes'
import InscricoesClube from '@/components/clube/InscricoesClube'
import { AtletasClube, DocumentosClube } from '@/components/clube/AtletasClube'
import TransferenciasClube from '@/components/clube/TransferenciasClube'
import DadosClube from '@/components/clube/DadosClube'
import VisaoGeralClube, { AbaClube } from '@/components/clube/VisaoGeralClube'
import { AlertTriangle, ArrowRightLeft, ExternalLink, FileText, LayoutDashboard, Loader2, LogOut, MapPin, Settings, UserPlus, Users } from 'lucide-react'
import EscudoClube from '@/components/EscudoClube'

type Aba = AbaClube

const abas: { id: Aba; label: string; icon: typeof Users }[] = [
  { id: 'visao', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'inscricoes', label: 'Inscrições', icon: UserPlus },
  { id: 'atletas', label: 'Atletas', icon: Users },
  { id: 'documentos', label: 'Documentos', icon: FileText },
  { id: 'transferencias', label: 'Transferências', icon: ArrowRightLeft },
  { id: 'dados', label: 'Dados do clube', icon: Settings },
]

export default function PainelClube() {
  const router = useRouter()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [clube, setClube] = useState<Clube | null>(null)
  const [config, setConfig] = useState<ConfigFederacao | null>(null)
  const [semClube, setSemClube] = useState(false)
  const [aba, setAba] = useState<Aba>('visao')
  // Muda quando atletas são registrados, para as outras abas recarregarem
  const [versao, setVersao] = useState(0)

  const carregarClube = useCallback(async (userId: string) => {
    const { data } = await supabase.from('clubes').select('*').eq('user_id', userId).maybeSingle()
    if (!data || !(data as Clube).ativo) {
      setSemClube(true)
      return
    }
    setClube(data as Clube)
  }, [])

  useEffect(() => {
    getPerfilLogado().then(async (p) => {
      if (!p) return router.replace('/area-do-clube')
      if (p.role !== 'clube') return router.replace(destinoDoPerfil(p))
      setPerfil(p)
      await carregarClube(p.id)
      const { data } = await supabase.from('federacao_config').select('taxa_transferencia, chave_pix, favorecido_pix').eq('id', 1).maybeSingle()
      setConfig((data as ConfigFederacao) || null)
    })
  }, [router, carregarClube])

  async function sair() {
    await supabase.auth.signOut()
    router.push('/area-do-clube')
  }

  if (semClube) {
    return (
      <main className="app-ui min-h-screen bg-[#F4F4F5] flex items-center justify-center px-6">
        <div className="bg-white rounded-3xl p-10 max-w-md text-center shadow-xl shadow-black/5">
          <AlertTriangle className="mx-auto text-fem-red mb-4" size={36} />
          <h1 className="text-xl font-black uppercase italic mb-2">Clube não encontrado</h1>
          <p className="text-sm text-gray-500 mb-6">Seu acesso não está ligado a um clube ativo. Fale com a federação.</p>
          <button onClick={sair} className="px-6 py-3 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red">Sair</button>
        </div>
      </main>
    )
  }

  if (!perfil || !clube) {
    return (
      <main className="app-ui min-h-screen bg-[#F4F4F5] flex items-center justify-center">
        <Loader2 className="animate-spin text-fem-red" size={40} />
      </main>
    )
  }

  const incompleto = !clube.responsavel_cpf || !clube.responsavel_telefone || !clube.escudo_url || !clube.endereco

  return (
    <main className="app-ui min-h-screen bg-[#F4F4F5] text-black overflow-x-hidden">
      {/* TOPO */}
      <header className="relative bg-[#0A0A0A] text-white px-4 sm:px-6 pt-8 pb-24 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[32rem] h-[32rem] bg-fem-red/25 blur-[140px] rounded-full pointer-events-none" />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="flex items-center justify-between gap-4 mb-10">
            <Link href="/" className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40 hover:text-white">← Portal FEM7SOC</Link>
            <button onClick={sair} className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-white hover:border-fem-red">
              Sair <LogOut size={14} />
            </button>
          </div>
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl sm:rounded-3xl bg-white flex items-center justify-center overflow-hidden">
              <EscudoClube nome={clube.nome} url={clube.escudo_url} className="w-full h-full p-2" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-fem-red">Área do Clube</p>
              <h1 className="text-2xl sm:text-3xl md:text-5xl font-black uppercase italic tracking-tighter leading-none break-words">{clube.nome}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-white/60">
                {clube.cidade && <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-fem-red" /> {clube.cidade}</span>}
                {clube.responsavel_nome && <span>Responsável: {clube.responsavel_nome}</span>}
                <Link href={`/clubes/${clube.slug}`} className="inline-flex items-center gap-1.5 font-semibold text-white/80 hover:text-white">
                  Página pública <ExternalLink size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-12 relative z-20 pb-24 min-w-0">
        {/* ABAS */}
        <nav className="bg-white border border-black/5 rounded-2xl p-1.5 shadow-xl shadow-black/5 flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {abas.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              className={`shrink-0 flex items-center gap-2 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${aba === id ? 'bg-fem-red text-white' : 'text-gray-500 hover:text-black hover:bg-[#F4F4F5]'}`}
            >
              <Icon size={15} /> {label}
              {id === 'dados' && incompleto && <span className="w-2 h-2 rounded-full bg-amber-500" />}
            </button>
          ))}
        </nav>

        {incompleto && aba !== 'dados' && (
          <button onClick={() => setAba('dados')} className="mt-4 w-full flex items-center gap-3 text-left bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900 hover:bg-amber-100 transition-colors">
            <AlertTriangle size={18} className="shrink-0" />
            <span><strong>Complete os dados do clube:</strong> escudo, endereço e CPF/telefone do responsável. Eles vão na ficha de inscrição. Clique aqui.</span>
          </button>
        )}

        <div className="mt-6">
          {aba === 'visao' && <VisaoGeralClube clube={clube} config={config} versao={versao} irPara={setAba} />}
          {aba === 'inscricoes' && (
            <InscricoesClube clube={clube} onClubeAtualizado={() => carregarClube(perfil.id)} onRegistrado={() => setVersao((v) => v + 1)} />
          )}
          {aba === 'atletas' && <AtletasClube clube={clube} versao={versao} />}
          {aba === 'documentos' && <DocumentosClube clube={clube} versao={versao} />}
          {aba === 'transferencias' && <TransferenciasClube clube={clube} config={config} />}
          {aba === 'dados' && <DadosClube clube={clube} onSalvo={() => carregarClube(perfil.id)} />}
        </div>
      </div>
    </main>
  )
}
