'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import SiteNav from '@/components/SiteNav'
import SiteFooter from '@/components/SiteFooter'
import PageHero from '@/components/PageHero'
import FormAtleta, { DadosAtleta } from '@/components/FormAtleta'
import { AlertTriangle, CheckCircle2, Loader2, Shield, ShieldCheck } from 'lucide-react'

type ClubeConvite = { nome: string; cidade: string | null; escudo_url: string | null }

export default function InscricaoPorLink() {
  const params = useParams<{ token: string }>()
  const token = params?.token
  const [clube, setClube] = useState<ClubeConvite | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [enviado, setEnviado] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    // Token mal formado nem chega a consultar o banco
    if (!/^[0-9a-f-]{36}$/i.test(token)) {
      setCarregando(false)
      return
    }
    supabase.rpc('clube_por_convite', { p_token: token }).then(({ data }) => {
      const lista = (data as ClubeConvite[] | null) || []
      setClube(lista[0] || null)
      setCarregando(false)
    })
  }, [token])

  async function salvar(dados: DadosAtleta) {
    const { error } = await supabase.rpc('inscrever_por_link', {
      p_token: token,
      p_nome: dados.nome,
      p_rg: dados.rg,
      p_cpf: dados.cpf,
      p_data_nascimento: dados.dataNascimento,
      p_foto_url: dados.fotoUrl,
      p_telefone: dados.telefone || null,
    })
    if (error) throw error
    setEnviado(dados.nome)
  }

  return (
    <main className="min-h-screen bg-[#F4F4F5] text-black flex flex-col">
      <SiteNav />

      <PageHero
        breadcrumb="Inscrição de Atleta"
        eyebrow="Inscrição pelo clube"
        title="Ficha do"
        highlight="Atleta"
        description="Preencha seus dados para o clube fazer o seu registro na Federação Mineira de Futebol 7 Society. Seus documentos ficam visíveis só para o clube e para a federação."
      />

      <section className="flex-1 px-6 pb-24">
        <div className="max-w-3xl mx-auto -mt-12 relative z-20">
          {carregando ? (
            <div className="bg-white rounded-3xl p-16 flex justify-center shadow-xl shadow-black/5">
              <Loader2 className="animate-spin text-fem-red" size={32} />
            </div>
          ) : !clube ? (
            <div className="bg-white border border-red-200 rounded-3xl p-10 text-center shadow-xl shadow-black/5">
              <AlertTriangle className="mx-auto text-fem-red mb-4" size={36} />
              <h2 className="text-xl font-black uppercase italic tracking-tight mb-2">Link inválido ou desativado</h2>
              <p className="text-sm text-gray-500 mb-6">Peça um link novo ao representante do seu clube.</p>
              <Link href="/" className="inline-flex px-6 py-3 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-fem-red transition-colors">
                Voltar ao início
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-black/5 rounded-3xl shadow-xl shadow-black/5 overflow-hidden">
              <div className="flex items-center gap-5 p-6 md:p-8 border-b border-black/5 bg-gradient-to-r from-fem-red/[0.06] to-transparent">
                <div className="w-16 h-16 shrink-0 rounded-2xl bg-white border border-black/5 flex items-center justify-center overflow-hidden">
                  {clube.escudo_url ? <img src={clube.escudo_url} alt={clube.nome} className="w-full h-full object-contain p-1" /> : <Shield className="text-fem-red" size={28} />}
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-fem-red">Você está se inscrevendo pelo</p>
                  <h2 className="text-2xl font-black uppercase italic tracking-tight">{clube.nome}</h2>
                  {clube.cidade && <p className="text-xs text-gray-500 font-semibold">{clube.cidade}</p>}
                </div>
              </div>

              <div className="p-6 md:p-8">
                {enviado ? (
                  <div className="text-center py-6">
                    <CheckCircle2 className="mx-auto text-green-600 mb-4" size={48} />
                    <h3 className="text-xl font-black uppercase italic tracking-tight mb-2">Ficha enviada!</h3>
                    <p className="text-sm text-gray-600 max-w-md mx-auto">
                      Pronto, {enviado.split(' ')[0]}. O {clube.nome} já recebeu seus dados. Quando o clube enviar a lista para a federação, você recebe o número de registro e a carteirinha.
                    </p>
                    <button onClick={() => setEnviado(null)} className="mt-6 px-6 py-3 bg-[#F4F4F5] hover:bg-black hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors">
                      Preencher outra ficha
                    </button>
                  </div>
                ) : (
                  <FormAtleta textoBotao="Enviar ficha para o clube" onSalvar={salvar} />
                )}
              </div>

              <div className="flex items-center gap-3 px-6 md:px-8 py-4 bg-[#FAFAFA] border-t border-black/5 text-gray-500">
                <ShieldCheck size={16} className="text-green-600 shrink-0" />
                <p className="text-[11px] font-semibold">RG, CPF e telefone não aparecem no site. Publicamente só ficam nome, foto e clube.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
