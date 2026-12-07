// Estilos compartilhados do painel administrativo (tema escuro)
export const cardAdmin = 'bg-[#0A0A0A] border border-white/5 rounded-[2rem] shadow-2xl'
export const labelAdmin = 'text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1'
export const inputAdmin =
  'w-full bg-white/[0.03] border border-white/10 p-4 rounded-2xl focus:border-fem-red outline-none transition-all font-bold text-sm placeholder:text-gray-600'
export const botaoAdmin =
  'py-4 px-6 bg-fem-red text-white font-black uppercase tracking-widest text-[11px] hover:bg-red-700 transition-all rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-fem-red/20 disabled:opacity-50'

export async function tokenAtual() {
  const { supabase } = await import('@/lib/supabase')
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token
}
