'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Clube, ConfigFederacao, formatMoeda, Lista, statusTransferencia, Transferencia } from '@/lib/clubes'
import { ArrowRightLeft, CheckCircle2, ChevronRight, Circle, FileText, IdCard, Link2, Settings, UserPlus, Users } from 'lucide-react'

export type AbaClube = 'visao' | 'inscricoes' | 'atletas' | 'documentos' | 'transferencias' | 'dados'

type Props = {
  clube: Clube
  config: ConfigFederacao | null
  versao: number
  irPara: (aba: AbaClube) => void
}

type Numeros = {
  atletas: number
  fichas: number
  fichasLink: number
  documentos: Lista[]
  totalDocumentos: number
  transferencias: Transferencia[]
}

export default function VisaoGeralClube({ clube, config, versao, irPara }: Props) {
  const [n, setN] = useState<Numeros | null>(null)

  useEffect(() => {
    Promise.all([
      supabase.from('atletas').select('id', { count: 'exact', head: true }).eq('clube_id', clube.id),
      supabase.from('inscricoes').select('origem').eq('clube_id', clube.id),
      supabase.from('listas').select('*', { count: 'exact' }).eq('clube_id', clube.id).order('numero', { ascending: false }).limit(3),
      supabase.rpc('listar_transferencias'),
    ]).then(([atl, fichas, listas, transf]) => {
      const f = (fichas.data as { origem: string }[]) || []
      setN({
        atletas: atl.count || 0,
        fichas: f.length,
        fichasLink: f.filter((x) => x.origem === 'link').length,
        documentos: (listas.data as Lista[]) || [],
        totalDocumentos: listas.count || 0,
        transferencias: ((transf.data as Transferencia[]) || []).slice(0, 4),
      })
    })
  }, [clube.id, versao])

  const dadosOk = !!(clube.escudo_url && clube.responsavel_cpf && clube.responsavel_telefone && clube.endereco)
  const abertas = n?.transferencias.filter((t) => t.status === 'aguardando_pagamento' || t.status === 'em_analise') || []

  const passos = [
    {
      feito: dadosOk,
      titulo: 'Complete os dados do clube',
      texto: 'Escudo, endereço e CPF/telefone do responsável. Eles vão na ficha de inscrição.',
      aba: 'dados' as AbaClube,
      acao: 'Abrir dados',
    },
    {
      feito: (n?.fichas || 0) > 0 || (n?.atletas || 0) > 0,
      titulo: 'Junte as fichas dos atletas',
      texto: 'Mande o link do clube no grupo do time ou cadastre você mesmo, com foto, RG, CPF e telefone.',
      aba: 'inscricoes' as AbaClube,
      acao: 'Ir para inscrições',
    },
    {
      feito: (n?.totalDocumentos || 0) > 0,
      titulo: 'Gere o documento',
      texto: 'Marque as fichas e gere a Ficha de Inscrição. Cada atleta recebe o nº de registro na hora.',
      aba: 'inscricoes' as AbaClube,
      acao: 'Gerar documento',
    },
    {
      feito: (n?.totalDocumentos || 0) > 0,
      titulo: 'Imprima as carteirinhas',
      texto: 'Baixe o PDF com frente e verso de cada carteirinha, pronto para imprimir.',
      aba: 'atletas' as AbaClube,
      acao: 'Ver atletas',
    },
  ]
  const feitos = passos.filter((p) => p.feito).length

  const cards = [
    { label: 'Atletas registrados', valor: n?.atletas, icon: Users, aba: 'atletas' as AbaClube, detalhe: 'com carteirinha na federação' },
    {
      label: 'Fichas aguardando',
      valor: n?.fichas,
      icon: UserPlus,
      aba: 'inscricoes' as AbaClube,
      detalhe: n && n.fichasLink > 0 ? `${n.fichasLink} enviada(s) pelo link` : 'prontas para o documento',
      alerta: (n?.fichas || 0) > 0,
    },
    { label: 'Documentos gerados', valor: n?.totalDocumentos, icon: FileText, aba: 'documentos' as AbaClube, detalhe: 'fichas de inscrição' },
    {
      label: 'Transferências abertas',
      valor: n ? abertas.length : undefined,
      icon: ArrowRightLeft,
      aba: 'transferencias' as AbaClube,
      detalhe: `taxa atual ${formatMoeda(config?.taxa_transferencia || 0)}`,
      alerta: abertas.some((t) => t.sou_destino && t.status === 'aguardando_pagamento'),
    },
  ]

  return (
    <div className="space-y-6">
      {/* NÚMEROS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {cards.map(({ label, valor, icon: Icon, aba, detalhe, alerta }) => (
          <button
            key={label}
            onClick={() => irPara(aba)}
            className="group text-left bg-white border border-black/5 rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all min-w-0"
          >
            <div className="flex items-center justify-between">
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${alerta ? 'bg-amber-100 text-amber-700' : 'bg-fem-red/10 text-fem-red'}`}>
                <Icon size={19} />
              </span>
              <ChevronRight size={18} className="text-gray-300 group-hover:text-fem-red transition-colors" />
            </div>
            <p className="font-display text-4xl md:text-5xl font-extrabold mt-4 leading-none">
              {valor === undefined ? <span className="inline-block w-10 h-9 bg-gray-100 rounded animate-pulse" /> : valor}
            </p>
            <p className="text-sm font-bold mt-2">{label}</p>
            <p className="text-xs text-gray-500 mt-0.5 truncate">{detalhe}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 [&>*]:min-w-0">
        {/* PASSO A PASSO */}
        <div className="bg-white border border-black/5 rounded-3xl p-5 md:p-8 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold uppercase">Como registrar seus atletas</h3>
              <p className="text-sm text-gray-500 mt-1">{feitos} de {passos.length} etapas concluídas</p>
            </div>
            <div className="w-14 h-14 shrink-0 relative">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#F4F4F5" strokeWidth="4" />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#B31312" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(feitos / passos.length) * 97.4} 97.4`} />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold">{Math.round((feitos / passos.length) * 100)}%</span>
            </div>
          </div>

          <ol className="mt-6 space-y-3">
            {passos.map((p, i) => (
              <li key={p.titulo} className={`flex gap-4 p-4 rounded-2xl border ${p.feito ? 'border-green-200 bg-green-50/60' : 'border-black/5 bg-[#FAFAFA]'}`}>
                <span className="shrink-0 mt-0.5">
                  {p.feito ? <CheckCircle2 className="text-green-600" size={22} /> : <Circle className="text-gray-300" size={22} />}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold">
                    <span className="text-gray-400 mr-1">{i + 1}.</span> {p.titulo}
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">{p.texto}</p>
                  {!p.feito && (
                    <button onClick={() => irPara(p.aba)} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-fem-red hover:underline">
                      {p.acao} <ChevronRight size={15} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-6">
          {/* ATALHOS */}
          <div className="bg-[#0A0A0A] text-white rounded-3xl p-5 md:p-7 relative overflow-hidden">
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-fem-red/40 blur-[60px] rounded-full pointer-events-none" />
            <h3 className="relative text-xl font-extrabold uppercase">Atalhos</h3>
            <div className="relative grid grid-cols-2 gap-2 mt-4">
              {[
                { label: 'Link de inscrição', icon: Link2, aba: 'inscricoes' as AbaClube },
                { label: 'Carteirinhas', icon: IdCard, aba: 'atletas' as AbaClube },
                { label: 'Pedir transferência', icon: ArrowRightLeft, aba: 'transferencias' as AbaClube },
                { label: 'Dados do clube', icon: Settings, aba: 'dados' as AbaClube },
              ].map(({ label, icon: Icon, aba }) => (
                <button key={label} onClick={() => irPara(aba)} className="flex items-center gap-2 p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-fem-red hover:border-fem-red transition-colors text-left text-sm font-semibold">
                  <Icon size={16} className="shrink-0" /> <span className="min-w-0">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ATIVIDADE RECENTE */}
          <div className="bg-white border border-black/5 rounded-3xl p-5 md:p-7 shadow-sm">
            <h3 className="text-xl font-extrabold uppercase">Atividade recente</h3>
            {!n ? (
              <div className="mt-4 space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />)}</div>
            ) : n.documentos.length === 0 && n.transferencias.length === 0 ? (
              <p className="text-sm text-gray-500 mt-3">Nada por aqui ainda. Quando você gerar documentos ou pedir transferências, eles aparecem aqui.</p>
            ) : (
              <ul className="mt-4 divide-y divide-black/5">
                {n.documentos.map((d) => (
                  <li key={d.id}>
                    <button onClick={() => irPara('documentos')} className="w-full flex items-center gap-3 py-3 text-left">
                      <span className="w-9 h-9 shrink-0 rounded-xl bg-fem-red/10 text-fem-red flex items-center justify-center"><FileText size={16} /></span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-bold">Documento nº {String(d.numero).padStart(5, '0')}</span>
                        <span className="block text-xs text-gray-500">{d.total} atleta(s) • {new Date(d.created_at).toLocaleDateString('pt-BR')}</span>
                      </span>
                      <ChevronRight size={16} className="text-gray-300" />
                    </button>
                  </li>
                ))}
                {n.transferencias.map((t) => (
                  <li key={t.id}>
                    <button onClick={() => irPara('transferencias')} className="w-full flex items-center gap-3 py-3 text-left">
                      <img src={t.atleta_foto} alt="" className="w-9 h-9 shrink-0 rounded-xl object-cover bg-gray-100" />
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-bold truncate">{t.atleta_nome}</span>
                        <span className="block text-xs text-gray-500 truncate">
                          {t.sou_destino ? `Vindo do ${t.origem_nome || 'sem clube'}` : `Indo para o ${t.destino_nome}`}
                        </span>
                      </span>
                      <span className={`shrink-0 px-2 py-1 rounded-full border text-[10px] font-bold ${statusTransferencia[t.status].cor}`}>
                        {statusTransferencia[t.status].label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
