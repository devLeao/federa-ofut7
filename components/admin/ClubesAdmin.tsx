'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { formatCpf } from '@/lib/atletas'
import { Clube, formatTelefone } from '@/lib/clubes'
import { botaoAdmin, cardAdmin, inputAdmin, labelAdmin, tokenAtual } from '@/components/admin/ui'
import { ExternalLink, Loader2, Plus, Power, Shield, Users } from 'lucide-react'

type ClubeComTotal = Clube & { atletas: { count: number }[] }

type Props = {
  podeEditar: boolean
  onVerAtletas: (clubeId: string) => void
}

export default function ClubesAdmin({ podeEditar, onVerAtletas }: Props) {
  const [clubes, setClubes] = useState<ClubeComTotal[]>([])
  const [carregando, setCarregando] = useState(true)
  const [clubeNome, setClubeNome] = useState('')
  const [cidade, setCidade] = useState('')
  const [responsavelNome, setResponsavelNome] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    const { data } = await supabase.from('clubes').select('*, atletas(count)').order('nome')
    setClubes((data as ClubeComTotal[]) || [])
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)
    const res = await fetch('/api/admin/clubes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await tokenAtual()}` },
      body: JSON.stringify({ clubeNome, cidade, responsavelNome, email, password }),
    })
    const result = await res.json()
    setSalvando(false)
    if (!res.ok) return alert('Erro ao criar clube: ' + result.error)
    alert(`Clube ${clubeNome} criado!\n\nPasse para o representante:\nSite: ${window.location.origin}/area-do-clube\nE-mail: ${email}\nSenha: a que você definiu`)
    setClubeNome(''); setCidade(''); setResponsavelNome(''); setEmail(''); setPassword('')
    carregar()
  }

  async function alternarAtivo(c: ClubeComTotal) {
    const acao = c.ativo ? 'Desativar' : 'Reativar'
    if (!confirm(`${acao} o ${c.nome}? ${c.ativo ? 'O representante perde o acesso e o clube some do site.' : ''}`)) return
    const { error } = await supabase.from('clubes').update({ ativo: !c.ativo }).eq('id', c.id)
    if (error) return alert('Erro: ' + error.message)
    carregar()
  }

  return (
    <div className={`grid gap-8 items-start ${podeEditar ? 'lg:grid-cols-[380px_1fr]' : ''}`}>
      {podeEditar && (
        <form onSubmit={criar} className={`${cardAdmin} p-8 space-y-5`}>
          <div className="flex items-center gap-3 mb-2">
            <Plus className="text-fem-red" size={20} />
            <h2 className="text-sm font-black uppercase tracking-[0.2em]">Novo clube</h2>
          </div>
          <p className="text-[11px] text-gray-500 -mt-2">Cria o clube e o login do representante. Ele completa o resto pelo painel.</p>
          <div className="space-y-2">
            <label className={labelAdmin}>Nome do clube</label>
            <input required value={clubeNome} onChange={(e) => setClubeNome(e.target.value)} className={inputAdmin} placeholder="Ex: Sueli FC" />
          </div>
          <div className="space-y-2">
            <label className={labelAdmin}>Cidade</label>
            <input value={cidade} onChange={(e) => setCidade(e.target.value)} className={inputAdmin} placeholder="Ex: Vespasiano" />
          </div>
          <div className="space-y-2">
            <label className={labelAdmin}>Nome do representante</label>
            <input required value={responsavelNome} onChange={(e) => setResponsavelNome(e.target.value)} className={inputAdmin} />
          </div>
          <div className="space-y-2">
            <label className={labelAdmin}>E-mail de acesso</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputAdmin} />
          </div>
          <div className="space-y-2">
            <label className={labelAdmin}>Senha temporária</label>
            <input required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputAdmin} placeholder="Mínimo 6 caracteres" />
          </div>
          <button disabled={salvando} className={`w-full ${botaoAdmin}`}>
            {salvando ? <Loader2 className="animate-spin" size={18} /> : 'Criar clube e acesso'}
          </button>
        </form>
      )}

      <div className={`${cardAdmin} p-6 md:p-8`}>
        <div className="flex items-center gap-3 mb-6">
          <Shield className="text-fem-red" size={20} />
          <h2 className="text-sm font-black uppercase tracking-[0.2em]">Clubes ({clubes.length})</h2>
        </div>
        {carregando ? (
          <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-fem-red" /></div>
        ) : clubes.length === 0 ? (
          <p className="text-gray-600 font-black uppercase text-[10px] tracking-[0.3em] py-10 text-center">Nenhum clube cadastrado</p>
        ) : (
          <ul className="space-y-3">
            {clubes.map((c) => (
              <li key={c.id} className={`p-4 bg-white/[0.02] border border-white/5 rounded-2xl ${c.ativo ? '' : 'opacity-50'}`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 shrink-0 rounded-xl bg-white flex items-center justify-center overflow-hidden">
                    {c.escudo_url ? <img src={c.escudo_url} alt="" className="w-full h-full object-contain p-1" /> : <Shield className="text-fem-red" size={20} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-black uppercase italic text-sm truncate">{c.nome}</p>
                    <p className="text-[10px] text-gray-500 font-bold tracking-wider truncate">
                      {c.cidade || 'Cidade não informada'} • {c.atletas?.[0]?.count ?? 0} atleta(s)
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => onVerAtletas(c.id)} title="Ver atletas" className="w-9 h-9 rounded-xl border border-white/10 text-gray-400 hover:text-white hover:border-white/30 flex items-center justify-center">
                      <Users size={14} />
                    </button>
                    <Link href={`/clubes/${c.slug}`} target="_blank" title="Página pública" className="w-9 h-9 rounded-xl border border-white/10 text-gray-400 hover:text-white hover:border-white/30 flex items-center justify-center">
                      <ExternalLink size={14} />
                    </Link>
                    {podeEditar && (
                      <button
                        onClick={() => alternarAtivo(c)}
                        title={c.ativo ? 'Desativar clube' : 'Reativar clube'}
                        className={`flex items-center gap-2 px-3 rounded-xl border text-[9px] font-black uppercase tracking-widest ${c.ativo ? 'border-green-500/30 text-green-400 hover:border-red-500/50 hover:text-red-400' : 'border-white/10 text-gray-500 hover:text-green-400'}`}
                      >
                        <Power size={12} /> {c.ativo ? 'Ativo' : 'Inativo'}
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-white/5 grid sm:grid-cols-3 gap-2 text-[11px] text-gray-400">
                  <span><span className="text-gray-600">Responsável:</span> {c.responsavel_nome || '—'}</span>
                  <span><span className="text-gray-600">CPF:</span> {c.responsavel_cpf ? formatCpf(c.responsavel_cpf) : '—'}</span>
                  <span><span className="text-gray-600">Contato:</span> {c.responsavel_telefone ? formatTelefone(c.responsavel_telefone) : c.responsavel_email || '—'}</span>
                  {c.endereco && <span className="sm:col-span-3"><span className="text-gray-600">Endereço:</span> {c.endereco}</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
