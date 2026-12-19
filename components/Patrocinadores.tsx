import Image from 'next/image'

// Faixa com todos os patrocinadores, no fim das páginas (logo acima do rodapé)
const patrocinadores = [
  { nome: 'Koala Esportes', src: '/patrocinador3.jpg', href: null, fundo: 'bg-[#EEC837]' },
  { nome: 'DevLeão Agency', src: '/patrocinador1.png', href: 'https://devleaoagencia.netlify.app/', fundo: 'bg-[#0A0A0A]' },
  { nome: 'Liga 13', src: '/patrocinador2.png', href: 'https://liga13.vercel.app/', fundo: 'bg-[#0A0A0A]' },
]

export default function Patrocinadores() {
  return (
    <section className="bg-white border-t border-black/5 py-14 px-6">
      <div className="max-w-5xl mx-auto text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.35em] text-fem-red">Quem apoia o Fut 7 mineiro</p>
        <h2 className="mt-2 text-2xl md:text-3xl font-black uppercase italic tracking-tighter text-black">Patrocinadores</h2>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
          {patrocinadores.map(({ nome, src, href, fundo }) => {
            const conteudo = (
              <>
                <div className={`h-32 md:h-36 flex items-center justify-center p-4 ${fundo}`}>
                  <Image src={src} alt={nome} width={180} height={140} className="object-contain max-h-full w-auto group-hover:scale-105 transition-transform duration-500" />
                </div>
                <p className="py-3 text-[11px] font-black uppercase tracking-widest text-gray-600 group-hover:text-fem-red transition-colors">{nome}</p>
              </>
            )
            const classe = 'group block rounded-2xl overflow-hidden border border-black/5 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-500'
            return href ? (
              <a key={nome} href={href} target="_blank" rel="noopener noreferrer" className={classe}>{conteudo}</a>
            ) : (
              <div key={nome} className={classe}>{conteudo}</div>
            )
          })}
        </div>
        <a
          href="https://wa.me/553188211021?text=Olá! Tenho interesse em anunciar na FEM7SOC."
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-8 text-[11px] font-black uppercase tracking-widest text-gray-500 hover:text-fem-red transition-colors"
        >
          Quer ser patrocinador? Fale com a federação →
        </a>
      </div>
    </section>
  )
}
