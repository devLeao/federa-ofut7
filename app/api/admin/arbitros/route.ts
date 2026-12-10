import { NextResponse } from 'next/server'
import { adminClient, conferirAdmin, criarAcesso } from '@/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

// Cria acesso de árbitro ou de consulta (pessoa autorizada pelo admin
// a ver os dados dos atletas, sem poder alterar nada).
export async function POST(request: Request) {
  try {
    const supabaseAdmin = adminClient()

    const negado = await conferirAdmin(supabaseAdmin, request)
    if (negado) return NextResponse.json({ error: negado.error }, { status: negado.status })

    const { nome, email, password, role } = await request.json()
    if (!nome?.trim() || !email?.trim() || !password || password.length < 6) {
      return NextResponse.json({ error: 'Preencha nome, e-mail e uma senha de no mínimo 6 caracteres.' }, { status: 400 })
    }

    const papel = role === 'consulta' ? 'consulta' : 'arbitro'
    const { error } = await criarAcesso(supabaseAdmin, { nome, email, password, role: papel })
    if (error) return NextResponse.json({ error }, { status: 400 })

    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
