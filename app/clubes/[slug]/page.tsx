'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { formatRegistro } from '@/lib/atletas'
import { ClubePublico } from '@/lib/clubes'
import SiteNav from '@/components/SiteNav'
import SiteFooter from '@/components/SiteFooter'
import { AlertTriangle, ArrowLeft, Loader2, MapPin, Search, Shield, Users } from 'lucide-react'

type AtletaElenco = { registro: number; nome: string; foto_url: string }

export default function PaginaClube() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug
  const [clube, setClube] = useState<ClubePublico | null>(null)
  const [atletas, setAtletas] = useState<AtletaElenco[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')

  useEffect(() => {
    if (!slug) return
    Promise.all([
      supabase.from('clubes_publico').select('*').eq('slug', slug).maybeSingle(),
      supabase.from('atletas_publico').select('registro, nome, foto_url').eq('clube_slug', slug).order('nome'),
    ]).then(([c, a]) => {
      setClube((c.data as ClubePublico) || null)
      setAtletas((a.data as AtletaElenco[]) || [])
      setLoading(false)
    })
  }, [slug])

  const termo = busca.trim().toLowerCase().replace(/^#/, '')
  const filtrados = atletas.filter((a) => !termo || a.nome.toLowerCase().includes(termo) || formatRegistro(a.registro).includes(termo))

  return (
    <main className="min-h-screen bg-[#F4F4F5] text-black flex flex-col">
      <SiteNav />

      {loading ? (
        <div className="flex-1 flex items-center justify-center pt-32 pb-20">
          <Loader2 className="animate-spin text-fem-red" size={36} />
        </div>
      ) : !clube ? (
        <div className="flex-1 flex items-center justify-center px-6 pt-32 pb-20">
          <div className="bg-white rounded-3xl p-10 max-w-md text-center shadow-xl shadow-black/5">
            <AlertTriangle className="mx-auto text-fem-red mb-4" size={36} />
            <h1 className="text-xl font-black uppercase italic mb-2">Clube não encontrado</h1>
            <Link href="/clubes" className="inline-flex mt-4 px-6 py-3 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red">Ver todos os clubes</Link>
          </div>
        </div>
      ) : (
        <>
          <section className="relative bg-[#0A0A0A] text-white pt-36 pb-28 px-6 overflow-hidden">
            <div className="absolute -top-40 -left-40 w-[36rem] h-[36rem] bg-fem-red/25 blur-[140px] rounded-full pointer-events-none" />
            {clube.escudo_url && (
              <img src={clube.escudo_url} alt="" className="absolute -right-16 top-1/2 -translate-y-1/2 w-[28rem] opacity-[0.06] pointer-events-none select-none hidden md:block" />
            )}
            <div className="max-w-7xl mx-auto relative z-10">
              <Link href="/clubes" className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-white/40 hover:text-white mb-10">
                <ArrowLeft size={14} /> Clubes filiados
              </Link>
              <div className="flex flex-col md:flex-row md:items-end gap-8">
                <div className="w-32 h-32 md:w-40 md:h-40 shrink-0 rounded-[2rem] bg-white flex items-center justify-center overflow-hidden shadow-2xl shadow-fem-red/20">
                  {clube.escudo_url ? <img src={clube.escudo_url} alt={clube.nome} className="w-full h-full object-contain p-3" /> : <Shield className="text-fem-red" size={56} />}
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-fem-red mb-3">Clube filiado FEM7SOC</p>
                  <h1 className="text-4xl md:text-7xl font-black uppercase italic tracking-tighter leading-[0.9]">{clube.nome}</h1>
                  <div className="flex flex-wrap gap-5 mt-5 text-[11px] font-bold uppercase tracking-widest text-white/60">
                    <span className="flex items-center gap-2"><MapPin size={14} className="text-fem-red" /> {clube.cidade || 'Minas Gerais'}</span>
                    <span className="flex items-center gap-2"><Users size={14} className="text-fem-red" /> {atletas.length} atleta(s) registrado(s)</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="flex-1 px-6 pb-24">
            <div className="max-w-7xl mx-auto">
              <div className="-mt-12 relative z-20 bg-white border border-black/5 rounded-3xl shadow-xl shadow-black/5 p-3 md:p-4">
                <div className="relative">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Buscar atleta do elenco..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className="w-full bg-[#F4F4F5] border border-transparent focus:border-fem-red/40 focus:bg-white p-4 pl-14 rounded-2xl outline-none transition-all font-semibold text-sm placeholder:text-gray-400"
                  />
                </div>
              </div>

              <h2 className="mt-10 mb-6 text-[11px] font-black uppercase tracking-[0.25em] text-gray-500">Elenco registrado • {filtrados.length}</h2>

              {filtrados.length === 0 ? (
                <div className="text-center py-24 bg-white border-2 border-dashed border-black/10 rounded-3xl">
                  <Users className="mx-auto text-gray-300 mb-4" size={40} />
                  <p className="text-sm font-black uppercase tracking-[0.2em] text-gray-400">
                    {termo ? 'Nenhum atleta encontrado' : 'Nenhum atleta registrado ainda'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
                  {filtrados.map((a) => (
                    <article key={a.registro} className="group bg-white rounded-2xl overflow-hidden border border-black/5 shadow-sm hover:shadow-2xl hover:shadow-black/10 hover:-translate-y-1 transition-all duration-500">
                      <div className="relative aspect-[3/4] overflow-hidden bg-gray-100">
                        <img src={a.foto_url} alt={a.nome} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
                        <span className="absolute bottom-3 left-3 text-white font-black text-[11px] tracking-[0.2em]">#{formatRegistro(a.registro)}</span>
                      </div>
                      <div className="p-4">
                        <h3 className="text-sm md:text-base font-black uppercase italic leading-tight tracking-tight line-clamp-2 min-h-[2.5em]">{a.nome}</h3>
                      </div>
                      <div className="bg-fem-red text-white text-center py-1.5 text-[9px] font-black uppercase tracking-[0.4em]">Atleta</div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      <SiteFooter />
    </main>
  )
}
