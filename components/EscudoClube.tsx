// Escudo do clube. Sem escudo enviado, desenha um escudo com as iniciais
// e uma cor fixa por clube (o mesmo nome sempre gera a mesma cor).

const CORES = [
  ['#B31312', '#7A0C0C'],
  ['#1D4ED8', '#1E3A8A'],
  ['#047857', '#064E3B'],
  ['#B45309', '#78350F'],
  ['#6D28D9', '#4C1D95'],
  ['#0F766E', '#134E4A'],
  ['#111827', '#000000'],
  ['#BE185D', '#831843'],
]

const IGNORAR = new Set(['TESTE', 'FC', 'EC', 'SC', 'AC', 'DE', 'DA', 'DO', 'DOS', 'DAS', 'E', 'CLUBE', 'ESPORTE', 'FUTEBOL'])

function iniciais(nome: string) {
  const palavras = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
  const fortes = palavras.filter((p) => !IGNORAR.has(p))
  const base = fortes.length ? fortes : palavras
  return base.slice(0, 2).map((p) => p[0]).join('') || '?'
}

function corDoNome(nome: string) {
  let h = 0
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return CORES[h % CORES.length]
}

type Props = {
  nome: string
  url?: string | null
  className?: string
}

export default function EscudoClube({ nome, url, className = 'w-12 h-12' }: Props) {
  if (url) {
    return <img src={url} alt={`Escudo do ${nome}`} className={`${className} object-contain`} />
  }

  const [cor, sombra] = corDoNome(nome)
  const texto = iniciais(nome)
  const id = `esc-${texto}-${cor.slice(1)}`

  return (
    <svg viewBox="0 0 100 116" className={className} role="img" aria-label={`Escudo do ${nome}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={cor} />
          <stop offset="1" stopColor={sombra} />
        </linearGradient>
      </defs>
      <path d="M50 3 L94 16 V54 C94 82 74 101 50 113 C26 101 6 82 6 54 V16 Z" fill={`url(#${id})`} stroke="#fff" strokeWidth="3" />
      <path d="M50 12 L85 22 V54 C85 76 69 92 50 102 C31 92 15 76 15 54 V22 Z" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
      <text
        x="50"
        y={texto.length > 1 ? 68 : 70}
        textAnchor="middle"
        fontFamily="Arial Black, Arial, sans-serif"
        fontWeight="900"
        fontSize={texto.length > 1 ? 34 : 42}
        fill="#fff"
      >
        {texto}
      </text>
    </svg>
  )
}
