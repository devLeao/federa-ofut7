import { NextResponse } from 'next/server'
import { adminClient, conferirAdmin, criarAcesso } from '@/lib/supabaseAdmin'
import { slugify } from '@/lib/clubes'

export const dynamic = 'force-dynamic'

// O admin cria o clube já com o acesso do representante.
export async function POST(request: Request) {
  try {
    const supabaseAdmin = adminClient()

    const negado = await conferirAdmin(supabaseAdmin, request)
    if (negado) return NextResponse.json({ error: negado.error }, { status: negado.status })

    const { clubeNome, cidade, responsavelNome, email, password } = await request.json()
    if (!clubeNome?.trim() || clubeNome.trim().length < 2) {
      return NextResponse.json({ error: 'Informe o nome do clube.' }, { status: 400 })
    }
    if (!responsavelNome?.trim() || !email?.trim() || !password || password.length < 6) {
      return NextResponse.json(
        { error: 'Preencha o nome do representante, o e-mail e uma senha de no mínimo 6 caracteres.' },
        { status: 400 },
      )
    }

    // Endereço da página pública do clube: /clubes/<slug>
    const base = slugify(clubeNome) || 'clube'
    const { data: parecidos } = await supabaseAdmin.from('clubes').select('slug').like('slug', `${base}%`)
    const usados = new Set((parecidos || []).map((c) => c.slug))
    let slug = base
    for (let n = 2; usados.has(slug); n++) slug = `${base}-${n}`

    const { error: acessoError, userId } = await criarAcesso(supabaseAdmin, {
      nome: responsavelNome,
      email,
      password,
      role: 'clube',
    })
    if (acessoError || !userId) return NextResponse.json({ error: acessoError }, { status: 400 })

    const { error: clubeError } = await supabaseAdmin.from('clubes').insert({
      nome: clubeNome.trim(),
      slug,
      cidade: cidade?.trim() || null,
      responsavel_nome: responsavelNome.trim(),
      responsavel_email: email.trim().toLowerCase(),
      user_id: userId,
    })
    if (clubeError) {
      // Sem clube o acesso não serve para nada: desfaz
      await supabaseAdmin.auth.admin.deleteUser(userId)
      return NextResponse.json({ error: clubeError.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true, slug })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
