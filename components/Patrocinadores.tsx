import Image from 'next/image'

// Faixa "Patrocinadores oficiais" no fim das páginas, logo acima do rodapé.
// Logos sem card: em cinza e apagadas; ganham cor quando passa o mouse.
const patrocinadores = [
  { nome: 'Koala Esportes', src: '/patrocinador3.png', href: null, largura: 160, altura: 139 },
  { nome: 'DevLeão Agency', src: '/patrocinador1.png', href: 'https://devleaoagencia.netlify.app/', largura: 90, altura: 85 },
  { nome: 'Liga 13', src: '/patrocinador2.png', href: 'https://liga13.vercel.app/', largura: 70, altura: 90 },
]

export default function Patrocinadores() {
  return (
    <section className="bg-black py-10 md:py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <p className="text-center text-[10px] md:text-[11px] font-black uppercase tracking-[0.4em] text-white/45">
          Patrocinadores oficiais
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-12 gap-y-8 md:gap-x-20">
          {patrocinadores.map(({ nome, src, href, largura, altura }) => {
            const logo = (
              <Image
                src={src}
                alt={nome}
                width={largura}
                height={altura}
                title={nome}
                className="h-16 md:h-20 w-auto object-contain grayscale brightness-150 opacity-70 transition-all duration-500 group-hover:grayscale-0 group-hover:brightness-100 group-hover:opacity-100 group-hover:scale-105"
              />
            )
            return href ? (
              <a key={nome} href={href} target="_blank" rel="noopener noreferrer" className="group" aria-label={nome}>
                {logo}
              </a>
            ) : (
              <div key={nome} className="group">
                {logo}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
