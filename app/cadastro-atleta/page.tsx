import Link from 'next/link'
import SiteNav from '@/components/SiteNav'
import SiteFooter from '@/components/SiteFooter'
import PageHero from '@/components/PageHero'
import { ArrowRight, FileCheck2, IdCard, Link2, Shield, UserPlus } from 'lucide-react'

// O registro de atletas agora é feito pelos clubes filiados.
const passos = [
  { icon: Shield, titulo: 'O clube é filiado', texto: 'A federação cria o acesso do clube e do representante.' },
  { icon: Link2, titulo: 'Atleta envia a ficha', texto: 'O representante cadastra o atleta ou manda o link do clube para ele preencher.' },
  { icon: FileCheck2, titulo: 'Clube gera o documento', texto: 'Com as fichas prontas, o clube envia a lista de atletas para a federação.' },
  { icon: IdCard, titulo: 'Registro e carteirinha', texto: 'Cada atleta recebe o número de registro e a carteirinha na hora.' },
]

export default function ComoSeRegistrar() {
  return (
    <main className="min-h-screen bg-[#F4F4F5] text-black flex flex-col">
      <SiteNav />

      <PageHero
        breadcrumb="Registro de Atleta"
        eyebrow="Registro Oficial"
        title="Registro de"
        highlight="Atleta"
        description="O registro na FEM7SOC é feito pelo clube. Fale com o representante do seu time para receber o link da ficha de inscrição."
      />

      <section className="flex-1 px-6 pb-24">
        <div className="max-w-6xl mx-auto -mt-12 relative z-20 space-y-8">
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {passos.map(({ icon: Icon, titulo, texto }, i) => (
              <li key={titulo} className="bg-white border border-black/5 rounded-3xl p-6 shadow-xl shadow-black/5">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-fem-red/10 text-fem-red flex items-center justify-center">
                    <Icon size={22} />
                  </div>
                  <span className="text-4xl font-black italic text-black/10">{i + 1}</span>
                </div>
                <h3 className="text-base font-black uppercase italic tracking-tight">{titulo}</h3>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">{texto}</p>
              </li>
            ))}
          </ol>

          <div className="grid md:grid-cols-2 gap-5">
            <Link href="/area-do-clube" className="group bg-[#0A0A0A] text-white rounded-3xl p-8 flex items-center justify-between gap-6 hover:bg-fem-red transition-colors">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-fem-red group-hover:text-white/70">Sou representante</p>
                <h3 className="text-2xl font-black uppercase italic tracking-tight mt-1">Área do Clube</h3>
                <p className="text-sm text-white/60 mt-2">Inscreva atletas, gere documentos e carteirinhas.</p>
              </div>
              <ArrowRight className="shrink-0 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/clubes" className="group bg-white border border-black/5 rounded-3xl p-8 flex items-center justify-between gap-6 hover:border-fem-red transition-colors">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-fem-red">Sou atleta</p>
                <h3 className="text-2xl font-black uppercase italic tracking-tight mt-1">Clubes filiados</h3>
                <p className="text-sm text-gray-500 mt-2">Veja os clubes e os atletas já registrados.</p>
              </div>
              <UserPlus className="shrink-0 text-fem-red" />
            </Link>
          </div>

          <p className="text-center text-sm text-gray-500">
            Seu clube ainda não é filiado? Fale com a federação: <a href="mailto:contato@fem7soc.com.br" className="font-bold text-fem-red hover:underline">contato@fem7soc.com.br</a>
          </p>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
