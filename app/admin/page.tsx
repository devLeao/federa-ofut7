'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { destinoDoPerfil, getPerfilLogado, Perfil } from '@/lib/perfil'
import ClubesAdmin from '@/components/admin/ClubesAdmin'
import TransferenciasAdmin from '@/components/admin/TransferenciasAdmin'
import AtletasAdmin from '@/components/admin/AtletasAdmin'
import AcessosAdmin from '@/components/admin/AcessosAdmin'
import ConfigAdmin from '@/components/admin/ConfigAdmin'
import { ArrowLeft, ArrowRightLeft, Eye, FileClock, KeyRound, Loader2, LogOut, Settings, Shield, Users, UserX } from 'lucide-react'

type Aba = 'clubes' | 'transferencias' | 'atletas' | 'acessos' | 'config'

export default function AreaAdmin() {
  const router = useRouter()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [aba, setAba] = useState<Aba>('clubes')
  const [clubeFiltro, setClubeFiltro] = useState('')
  const [versao, setVersao] = useState(0)
  const [pendentes, setPendentes] = useState(0)
  const [resumo, setResumo] = useState<{ clubes: number; atletas: number; semClube: number; fichas: number } | null>(null)

  // Só admin e consulta entram aqui
  useEffect(() => {
    getPerfilLogado().then((p) => {
      if (!p) return router.replace('/area-do-arbitro')
      if (p.role !== 'admin' && p.role !== 'consulta') return router.replace(destinoDoPerfil(p))
      setPerfil(p)
    })
  }, [router])

  // Números do resumo no topo
  useEffect(() => {
    if (!perfil) return
    Promise.all([
      supabase.from('clubes').select('id', { count: 'exact', head: true }).eq('ativo', true),
      supabase.from('atletas').select('id', { count: 'exact', head: true }),
      supabase.from('atletas').select('id', { count: 'exact', head: true }).is('clube_id', null),
      supabase.from('inscricoes').select('id', { count: 'exact', head: true }),
    ]).then(([c, a, s, f]) => {
      setResumo({ clubes: c.count || 0, atletas: a.count || 0, semClube: s.count || 0, fichas: f.count || 0 })
    })
  }, [perfil, versao])

  // Contador de transferências esperando decisão
  useEffect(() => {
    if (!perfil) return
    supabase.rpc('listar_transferencias').then(({ data }) => {
      const lista = (data as { status: string }[]) || []
      setPendentes(lista.filter((t) => t.status === 'aguardando_pagamento' || t.status === 'em_analise').length)
    })
  }, [perfil, versao])

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/area-do-arbitro')
  }

  if (!perfil) {
    return (
      <main className="app-ui min-h-screen bg-[#050505] flex items-center justify-center">
        <Loader2 className="animate-spin text-fem-red" size={40} />
      </main>
    )
  }

  const isAdmin = perfil.role === 'admin'
  const abas: { id: Aba; label: string; icon: typeof Users; badge?: number }[] = [
    { id: 'clubes', label: 'Clubes', icon: Shield },
    { id: 'transferencias', label: 'Transferências', icon: ArrowRightLeft, badge: pendentes },
    { id: 'atletas', label: 'Atletas', icon: Users },
    ...(isAdmin ? [{ id: 'acessos' as Aba, label: 'Acessos', icon: KeyRound }] : []),
    { id: 'config', label: 'Taxa e Pix', icon: Settings },
  ]

  return (
    <main className="app-ui min-h-screen bg-[#050505] text-white pt-16 md:pt-24 px-4 sm:px-6 pb-20 overflow-x-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-10">
          <div>
            {isAdmin ? (
              <Link href="/area-do-arbitro/dashboard" className="text-gray-500 hover:text-fem-red transition-all flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest mb-3">
                <ArrowLeft size={14} /> Painel de Súmulas
              </Link>
            ) : (
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">
                <Eye size={14} className="text-fem-red" /> Acesso somente leitura
              </p>
            )}
            <h1 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter">
              Painel da <span className="text-fem-red">Federação</span>
            </h1>
            <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mt-1">{perfil.nome}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-6 py-3 bg-white/5 border border-white/10 rounded-xl hover:bg-red-500/10 hover:border-red-500/50 transition-all text-gray-400 hover:text-red-500"
          >
            <span className="text-[10px] font-black uppercase tracking-widest">Encerrar Sessão</span>
            <LogOut size={16} />
          </button>
        </div>

        {/* RESUMO */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          {[
            { label: 'Clubes ativos', valor: resumo?.clubes, aba: 'clubes' as Aba, icon: Shield },
            { label: 'Atletas registrados', valor: resumo?.atletas, aba: 'atletas' as Aba, icon: Users },
            { label: 'Atletas sem clube', valor: resumo?.semClube, aba: 'atletas' as Aba, icon: UserX, filtro: 'sem' },
            { label: 'Fichas nos clubes', valor: resumo?.fichas, aba: 'clubes' as Aba, icon: FileClock, dica: 'ainda sem documento' },
            { label: 'Transferências abertas', valor: resumo ? pendentes : undefined, aba: 'transferencias' as Aba, icon: ArrowRightLeft, alerta: pendentes > 0 },
          ].map(({ label, valor, aba: destino, icon: Icon, filtro, dica, alerta }) => (
            <button
              key={label}
              onClick={() => {
                if (filtro) setClubeFiltro(filtro)
                setAba(destino)
              }}
              className={`text-left p-4 md:p-5 rounded-2xl border transition-colors ${alerta ? 'bg-fem-red/10 border-fem-red/40 hover:border-fem-red' : 'bg-[#0A0A0A] border-white/5 hover:border-white/20'}`}
            >
              <Icon size={18} className={alerta ? 'text-fem-red' : 'text-gray-500'} />
              <p className="font-display text-3xl md:text-4xl font-extrabold mt-3 leading-none">
                {valor === undefined ? <span className="inline-block w-8 h-7 bg-white/10 rounded animate-pulse" /> : valor}
              </p>
              <p className="text-sm font-semibold text-gray-300 mt-1.5">{label}</p>
              {dica && <p className="text-xs text-gray-500">{dica}</p>}
            </button>
          ))}
        </div>

        <nav className="flex gap-1 p-1.5 bg-[#0A0A0A] border border-white/5 rounded-2xl mb-8 overflow-x-auto [scrollbar-width:none]">
          {abas.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              className={`shrink-0 flex items-center gap-2 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${aba === id ? 'bg-fem-red text-white' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
            >
              <Icon size={15} /> {label}
              {!!badge && <span className={`min-w-5 h-5 px-1.5 rounded-full text-[9px] flex items-center justify-center ${aba === id ? 'bg-white text-fem-red' : 'bg-fem-red text-white'}`}>{badge}</span>}
            </button>
          ))}
        </nav>

        {aba === 'clubes' && (
          <ClubesAdmin
            podeEditar={isAdmin}
            onVerAtletas={(id) => {
              setClubeFiltro(id)
              setAba('atletas')
            }}
          />
        )}
        {aba === 'transferencias' && <TransferenciasAdmin podeDecidir={isAdmin} onMudou={() => setVersao((v) => v + 1)} />}
        {aba === 'atletas' && <AtletasAdmin clubeFiltro={clubeFiltro} onClubeFiltro={setClubeFiltro} versao={versao} />}
        {aba === 'acessos' && isAdmin && <AcessosAdmin />}
        {aba === 'config' && <ConfigAdmin podeEditar={isAdmin} />}
      </div>
    </main>
  )
}
