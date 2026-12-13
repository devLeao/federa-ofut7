'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Perfil } from '@/lib/perfil'
import { botaoAdmin, cardAdmin, inputAdmin, labelAdmin, tokenAtual } from '@/components/admin/ui'
import { Eye, Loader2, Power, UserPlus, Users } from 'lucide-react'

// Acessos antigos de árbitro só aparecem na lista (para poder desativar)
const papeis = {
  arbitro: { label: 'Árbitro (antigo)', desc: '' },
  consulta: { label: 'Consulta', desc: 'Vê atletas (com CPF/RG), clubes e transferências. Não altera nada.' },
} as const

type Papel = keyof typeof papeis

export default function AcessosAdmin() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Papel>('consulta')
  const [loading, setLoading] = useState(false)
  const [acessos, setAcessos] = useState<Perfil[]>([])

  const carregar = useCallback(async () => {
    const { data } = await supabase.from('perfis').select('*').in('role', ['arbitro', 'consulta']).order('nome')
    setAcessos((data as Perfil[]) || [])
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/admin/arbitros', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await tokenAtual()}` },
      body: JSON.stringify({ nome, email, password, role }),
    })
    const result = await res.json()
    setLoading(false)
    if (!res.ok) return alert('Erro ao criar acesso: ' + result.error)
    alert(`Acesso de ${papeis[role].label.toLowerCase()} criado para ${nome}!`)
    setNome(''); setEmail(''); setPassword('')
    carregar()
  }

  async function toggleAtivo(p: Perfil) {
    const { error } = await supabase.from('perfis').update({ ativo: !p.ativo }).eq('id', p.id)
    if (error) return alert('Erro ao atualizar: ' + error.message)
    carregar()
  }

  return (
    <div className="grid lg:grid-cols-2 gap-8 items-start">
      <form onSubmit={criar} className={`${cardAdmin} p-8 md:p-10 space-y-6`}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-fem-red/10 rounded-2xl flex items-center justify-center text-fem-red">
            <UserPlus size={24} />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase italic tracking-tighter">Novo acesso</h2>
            <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">Pessoas autorizadas a consultar</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {(['consulta'] as Papel[]).map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => setRole(p)}
              className={`text-left p-4 rounded-2xl border transition-all ${role === p ? 'border-fem-red bg-fem-red/10' : 'border-white/10 hover:border-white/25'}`}
            >
              <p className="text-xs font-black uppercase tracking-widest">{papeis[p].label}</p>
              <p className="text-[10px] text-gray-500 mt-1 leading-snug">{papeis[p].desc}</p>
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <label className={labelAdmin}>Nome completo</label>
          <input required value={nome} onChange={(e) => setNome(e.target.value)} className={inputAdmin} />
        </div>
        <div className="space-y-2">
          <label className={labelAdmin}>E-mail de acesso</label>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputAdmin} />
        </div>
        <div className="space-y-2">
          <label className={labelAdmin}>Senha temporária</label>
          <input required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputAdmin} placeholder="Mínimo 6 caracteres" />
        </div>
        <button disabled={loading} className={`w-full ${botaoAdmin}`}>
          {loading ? <Loader2 className="animate-spin" /> : 'Gerar acesso oficial'}
        </button>
      </form>

      <div className={`${cardAdmin} p-8 md:p-10`}>
        <div className="flex items-center gap-3 mb-8">
          <Users className="text-fem-red" size={20} />
          <h2 className="text-sm font-black uppercase tracking-[0.2em]">Acessos ({acessos.length})</h2>
        </div>
        {acessos.length === 0 ? (
          <p className="text-gray-700 font-black uppercase text-[10px] tracking-[0.3em] py-10 text-center">Nenhum acesso cadastrado</p>
        ) : (
          <ul className="space-y-3">
            {acessos.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                <div className="min-w-0">
                  <p className={`font-black uppercase italic text-sm truncate ${p.ativo ? 'text-white' : 'text-gray-600 line-through'}`}>{p.nome}</p>
                  <p className="text-[10px] text-gray-500 font-bold tracking-wider truncate flex items-center gap-2">
                    {p.role === 'consulta' && <Eye size={11} className="text-fem-red shrink-0" />}
                    {papeis[p.role as Papel]?.label} • {p.email}
                  </p>
                </div>
                <button
                  onClick={() => toggleAtivo(p)}
                  title={p.ativo ? 'Desativar acesso' : 'Reativar acesso'}
                  className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all ${
                    p.ativo
                      ? 'border-green-500/30 text-green-400 hover:bg-red-500/10 hover:border-red-500/50 hover:text-red-400'
                      : 'border-white/10 text-gray-500 hover:border-green-500/50 hover:text-green-400'
                  }`}
                >
                  <Power size={12} /> {p.ativo ? 'Ativo' : 'Inativo'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
