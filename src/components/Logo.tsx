import { useId } from 'react'
import { cx } from '../lib/format'

/*
 * Logo do Residencial Vila Serena redesenhada em vetor (nítida em qualquer tamanho).
 * `light` = versão monocromática branca, para fundos azuis.
 */
const NAVY = '#0a2a4a'
const TEAL = '#11798a'

function Emblem({ light }: { light?: boolean }) {
  const clip = useId()
  const navy = light ? '#fff' : NAVY
  const teal = light ? '#fff' : TEAL
  return (
    <g>
      <defs>
        {/* Os prédios terminam um pouco acima do telhado, deixando o vão que separa as formas */}
        <clipPath id={clip}>
          <polygon points="90,28 192,28 192,115.4 142,84 90,114.8" />
        </clipPath>
      </defs>
      <path d="M100.8 106 A46 46 0 1 1 179.2 106" fill="none" stroke={teal} strokeWidth="3.4" strokeLinecap="round" />
      <g clipPath={`url(#${clip})`} fill={navy}>
        <polygon points="106,80 121,73.2 121,108 106,108" />
        <polygon points="124,58.5 141.3,51 141.3,108 124,108" />
        <polygon points="142.7,51 159,57.5 159,108 142.7,108" opacity={light ? 0.9 : 0.92} />
        <polygon points="162,70 177.5,77 177.5,108 162,108" />
      </g>
      <g fill={light ? 'var(--color-sidebar)' : '#fff'}>
        {[82, 89, 96].map((y) => <rect key={y} x="111.6" y={y} width="3.8" height="4" rx=".4" />)}
        {[60.5, 67.5, 74.5].flatMap((y) => [145.6, 151.6].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="3.6" height="4" rx=".4" />))}
        {[80, 87].flatMap((y) => [164.6, 170.6].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="3.4" height="4" rx=".4" />))}
      </g>
      <path d="M113 108.5 L142 89 L171 108.5" fill="none" stroke={navy} strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
      <g fill={navy}>
        <rect x="137.9" y="102.6" width="3.7" height="3.5" rx=".3" />
        <rect x="142.4" y="102.6" width="3.7" height="3.5" rx=".3" />
        <rect x="137.9" y="106.8" width="3.7" height="3.5" rx=".3" />
        <rect x="142.4" y="106.8" width="3.7" height="3.5" rx=".3" />
      </g>
      <path d="M84 124.5 Q140 102 196 124.5 Q140 111.5 84 124.5 Z" fill={teal} />
    </g>
  )
}

/** Emblema (prédios) — usado em espaços pequenos: topo mobile, cartão do morador. */
export function LogoMark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="80 30 120 98" aria-hidden className={cx('h-8 w-auto', className)}>
      <Emblem light={light} />
    </svg>
  )
}

/** Logo completa do Residencial Vila Serena. */
export function LogoFull({ className, light }: { className?: string; light?: boolean }) {
  const ink = light ? '#fff' : NAVY
  const teal = light ? 'rgb(255 255 255 / .75)' : TEAL
  return (
    <svg viewBox="42 28 196 176" role="img" aria-label="Residencial Vila Serena, Condomínio" className={cx('h-20 w-auto', className)}
      style={{ fontFamily: '"Montserrat Variable", "Instrument Sans Variable", sans-serif' }}>
      <Emblem light={light} />
      <text x="140" y="150" textAnchor="middle" fill={ink} fontSize="23.5" fontWeight="400" letterSpacing="-0.2">Residencial</text>
      <text x="140" y="178" textAnchor="middle" fill={ink} fontSize="29" fontWeight="800" letterSpacing="-0.6">Vila Serena</text>
      <line x1="62" y1="196" x2="94" y2="196" stroke={teal} strokeWidth="1.1" />
      <line x1="186" y1="196" x2="218" y2="196" stroke={teal} strokeWidth="1.1" />
      <text x="140" y="199" textAnchor="middle" fill={ink} fontSize="7.6" fontWeight="600" letterSpacing="2.6">CONDOMÍNIO</text>
    </svg>
  )
}

/** Emblema + nome em linha, para cabeçalhos estreitos. */
export function Logo({ sub }: { sub?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark className="h-9" />
      <div className="leading-tight">
        <p className="text-[15px] font-bold tracking-tight text-ink">Vila Serena</p>
        <p className="text-[12px] font-medium text-muted">{sub ?? 'Encomendas'}</p>
      </div>
    </div>
  )
}
