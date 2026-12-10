'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { ClubePublico } from '@/lib/clubes'
import SiteNav from '@/components/SiteNav'
import SiteFooter from '@/components/SiteFooter'
import PageHero, { HeroStat } from '@/components/PageHero'
import { AlertTriangle, ArrowRight, MapPin, Search, Shield, Users } from 'lucide-react'

export default function PaginaClubes() {
  const [clubes, setClubes] = useState<ClubePublico[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')

  useEffect(() => {
    supabase
      .from('clubes_publico')
      .select('*')
      .order('nome')
      .then(({ data, error }) => {
        if (error) setErro(error.message)
        else setClubes((data as ClubePublico[]) || [])
        setLoading(false)
      })
  }, [])

  const termo = busca.trim().toLowerCase()
  const filtrados = clubes.filter(
    (c) => !termo || c.nome.toLowerCase().includes(termo) || (c.cidade || '').toLowerCase().includes(termo),
  )
  const totalAtletas = clubes.reduce((soma, c) => soma + (c.total_atletas || 0), 0)

  return (
    <main className="min-h-screen bg-[#F4F4F5] text-black flex flex-col">
      <SiteNav />

      <PageHero
        breadcrumb="Clubes"
        eyebrow="Filiados"
        title="Clubes"
        highlight="Filiados"
        description="Clubes filiados à Federação Mineira de Futebol 7 Society e seus atletas registrados."
      >
        <HeroStat value={loading ? '—' : clubes.length} label="Clubes" />
        <HeroStat value={loading ? '—' : totalAtletas} label="Atletas" />
      </PageHero>

      <section className="flex-1 px-6 pb-24">
        <div className="max-w-7xl mx-auto">
          <div className="-mt-12 relative z-20 bg-white border border-black/5 rounded-3xl shadow-xl shadow-black/5 p-3 md:p-4">
            <div className="relative">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Buscar clube ou cidade..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full bg-[#F4F4F5] border border-transparent focus:border-fem-red/40 focus:bg-white p-4 pl-14 rounded-2xl outline-none transition-all font-semibold text-sm placeholder:text-gray-400"
              />
            </div>
          </div>

          {erro && (
            <div className="mt-10 bg-white border border-red-200 rounded-3xl p-10 text-center">
              <AlertTriangle className="mx-auto text-fem-red mb-4" size={36} />
              <p className="text-sm text-gray-500">Não foi possível carregar os clubes: {erro}</p>
            </div>
          )}

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-10">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white rounded-3xl h-64 border border-black/5 animate-pulse" />
              ))}
            </div>
          ) : !erro && filtrados.length === 0 ? (
            <div className="mt-10 text-center py-24 bg-white border-2 border-dashed border-black/10 rounded-3xl">
              <Shield className="mx-auto text-gray-300 mb-4" size={40} />
              <p className="text-sm font-black uppercase tracking-[0.2em] text-gray-400">
                {termo ? 'Nenhum clube encontrado' : 'Nenhum clube filiado ainda'}
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-10">
              {filtrados.map((c) => (
                <Link
                  key={c.id}
                  href={`/clubes/${c.slug}`}
                  className="group bg-white rounded-3xl border border-black/5 overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-black/10 hover:-translate-y-1 transition-all duration-500"
                >
                  <div className="relative h-40 bg-gradient-to-br from-[#0A0A0A] to-[#2a0606] flex items-center justify-center">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(179,19,18,0.45),transparent_60%)]" />
                    <div className="relative w-24 h-24 rounded-3xl bg-white flex items-center justify-center overflow-hidden shadow-2xl group-hover:scale-105 transition-transform duration-500">
                      {c.escudo_url ? <img src={c.escudo_url} alt={c.nome} className="w-full h-full object-contain p-2" /> : <Shield className="text-fem-red" size={40} />}
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-black uppercase italic tracking-tight leading-tight line-clamp-2">{c.nome}</h3>
                    <div className="flex items-center justify-between mt-3 text-[11px] font-bold text-gray-500">
                      <span className="flex items-center gap-1.5"><MapPin size={13} className="text-fem-red" /> {c.cidade || 'Minas Gerais'}</span>
                      <span className="flex items-center gap-1.5"><Users size={13} className="text-fem-red" /> {c.total_atletas}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-5 py-3 bg-fem-red text-white text-[9px] font-black uppercase tracking-[0.3em]">
                    Ver elenco <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
