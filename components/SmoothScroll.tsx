'use client'
import { ReactLenis, useLenis } from '@studio-freight/react-lenis'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

// Rolagem suave só na roda do mouse (computador). No celular o toque usa a
// rolagem nativa do aparelho: com o syncTouch ligado a tela "escorregava".
// Nas telas de sistema (painéis e formulários) a rolagem é sempre nativa.
const SEM_EFEITO = ['/admin', '/entrar', '/area-do-clube', '/area-do-arbitro', '/inscricao']

// children como "any": o react-lenis usa tipos antigos do React, e o
// ReactNode novo não é aceito por ele (quebra o build).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function SmoothScroll({ children }: { children: any }) {
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const lenis = useLenis()

  useEffect(() => {
    setMounted(true)
  }, [])

  // Reseta o scroll para o topo sempre que a rota mudar
  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true })
    else window.scrollTo(0, 0)
  }, [pathname, lenis])

  const semEfeito = SEM_EFEITO.some((rota) => pathname?.startsWith(rota))

  if (!mounted || semEfeito) {
    return <>{children}</>
  }

  return (
    <ReactLenis
      root
      autoRaf={true}
      options={{
        lerp: 0.12,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 1,
        touchMultiplier: 1,
      }}
    >
      {children}
    </ReactLenis>
  )
}
