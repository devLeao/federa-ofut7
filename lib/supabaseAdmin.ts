import { createClient } from '@supabase/supabase-js'

// Roda só no servidor: a service_role ignora o RLS, por isso NUNCA
// pode ter o prefixo NEXT_PUBLIC_ nem ser importada em página 'use client'.
export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.')
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
}

type AdminClient = ReturnType<typeof adminClient>

// Confere se quem chamou a rota é um admin ativo. Devolve a mensagem de erro, ou null se ok.
export async function conferirAdmin(supabaseAdmin: AdminClient, request: Request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return { status: 401, error: 'Não autenticado.' }

  const { data: { user } } = await supabaseAdmin.auth.getUser(token)
  if (!user) return { status: 401, error: 'Sessão inválida.' }

  const { data: perfil } = await supabaseAdmin
    .from('perfis')
    .select('role, ativo')
    .eq('id', user.id)
    .single()
  if (perfil?.role !== 'admin' || !perfil.ativo) {
    return { status: 403, error: 'Apenas administradores podem criar acessos.' }
  }
  return null
}

// Cria o login (auth) + perfil. Se o perfil falhar, desfaz o login.
export async function criarAcesso(
  supabaseAdmin: AdminClient,
  dados: { nome: string; email: string; password: string; role: 'arbitro' | 'consulta' | 'clube' },
) {
  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email: dados.email.trim().toLowerCase(),
    password: dados.password,
    email_confirm: true,
    user_metadata: { full_name: dados.nome.trim() },
  })
  if (createError || !created.user) {
    const msg = createError?.message?.includes('already') ? 'Já existe um acesso com este e-mail.' : createError?.message
    return { error: msg || 'Erro ao criar usuário.', userId: null }
  }

  const { error: perfilError } = await supabaseAdmin.from('perfis').insert({
    id: created.user.id,
    nome: dados.nome.trim(),
    email: created.user.email,
    role: dados.role,
  })
  if (perfilError) {
    await supabaseAdmin.auth.admin.deleteUser(created.user.id)
    return { error: perfilError.message, userId: null }
  }

  return { error: null, userId: created.user.id }
}
