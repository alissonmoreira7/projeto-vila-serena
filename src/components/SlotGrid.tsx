import { Lock } from 'lucide-react'
import type { Pkg } from '../lib/types'
import { cx } from '../lib/format'

export interface SlotInfo {
  id: number
  aptId: string | null
  packages: Pkg[]
}

export function buildSlots(slots: number[], packages: Pkg[]): SlotInfo[] {
  return slots.map((id) => {
    const inside = packages.filter((p) => p.status === 'aguardando' && p.slotId === id)
    return { id, aptId: inside[0]?.aptId ?? null, packages: inside }
  })
}

/** Plaquinha esmaltada com moldura de latão — o número da lacuna. */
export function SlotPlate({ n, active, className }: { n: number | string; active?: boolean; className?: string }) {
  return (
    <span className={cx(
      'font-plate inline-flex min-w-[2.1em] items-center justify-center rounded-[5px] px-1.5 pt-[3px] pb-[1px] font-bold leading-none ring-1 transition-colors',
      active ? 'bg-accent text-white ring-accent-bright' : 'bg-white text-ink ring-brass/80',
      className,
    )}>
      {typeof n === 'number' ? String(n).padStart(2, '0') : n}
    </span>
  )
}

/** Caixa de papelão vista de frente, com a etiqueta do apartamento. */
function Box({ apt, tone = 'kraft', size, ghost, stacked }: {
  apt?: string | null; tone?: 'kraft' | 'teal'; size: 'md' | 'lg'; ghost?: boolean; stacked?: boolean
}) {
  return (
    <span className={cx('absolute inset-0 flex items-end justify-center', ghost && 'anim-box')}>
      {stacked && (
        <span className="absolute bottom-[44%] h-[26%] w-[44%] translate-x-[16%] rounded-[3px] bg-[#b48f66] shadow-[inset_0_-3px_0_rgb(0_0_0/.08)]" />
      )}
      <span className={cx('relative flex items-center justify-center rounded-[4px] shadow-[inset_0_-4px_0_rgb(0_0_0/.08)]',
        size === 'lg' ? 'h-[46%] w-[68%]' : 'h-[44%] w-[70%]',
        ghost ? 'border-2 border-dashed border-accent bg-accent-soft' : tone === 'teal' ? 'bg-[#c9a47a] ring-2 ring-accent' : 'bg-[#c9a47a]')}>
        {!ghost && <span className="absolute inset-y-0 left-1/2 w-[14%] -translate-x-1/2 bg-black/[0.07]" />}
        {apt && !ghost && (
          <span className="font-plate relative rounded-[2px] bg-[#fbf8f2] px-1 pt-[2px] text-[11px] font-bold leading-[1.15] text-ink shadow-sm">
            {apt}
          </span>
        )}
      </span>
    </span>
  )
}

/**
 * Móvel de escaninhos da portaria (US-002). Cada nicho mostra a plaquinha numerada e,
 * quando ocupado, a caixa com a etiqueta do apartamento. Nicho de outro apto fica trancado.
 */
export function SlotGrid({ slots, selected, forApt, onSelect, onBlocked, size = 'md' }: {
  slots: SlotInfo[]; selected?: number | null; forApt?: string; onSelect?: (id: number) => void
  onBlocked?: (slot: SlotInfo) => void; size?: 'md' | 'lg'
}) {
  return (
    <div>
      <div className={cx('grid gap-1.5 sm:gap-2', size === 'lg' ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-4')}>
        {slots.map((s) => {
          const free = !s.aptId
          const same = !!forApt && s.aptId === forApt
          const blocked = !free && !same && !!forApt
          const isSel = selected === s.id
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={isSel}
              aria-label={`Lacuna ${s.id}, ${free ? 'livre' : `ocupada pelo Apto ${s.aptId}`}`}
              onClick={() => (blocked ? onBlocked?.(s) : onSelect?.(s.id))}
              className={cx(
                'group relative overflow-hidden rounded-[10px] text-left outline-none transition-[box-shadow,background-color] duration-150',
                'shadow-[inset_0_4px_8px_-6px_rgb(29_39_66/.25)] focus-visible:ring-2 focus-visible:ring-accent',
                size === 'lg' ? 'aspect-[5/4]' : 'aspect-[5/4] min-h-[68px]',
                isSel ? 'bg-white ring-2 ring-accent' : 'bg-[#eef1f6] hover:bg-white',
                blocked && 'cursor-not-allowed',
              )}
            >
              <span className="absolute left-2 top-2 z-10"><SlotPlate n={s.id} active={isSel} className={size === 'lg' ? 'text-[15px]' : 'text-[13px]'} /></span>
              {!free && <Box apt={s.aptId} size={size} tone={same ? 'teal' : 'kraft'} stacked={s.packages.length > 1} />}
              {free && isSel && <Box size={size} ghost />}
              {free && !isSel && (
                <span className="absolute bottom-2 left-2 text-[11.5px] font-medium text-ok opacity-80 group-hover:opacity-100">Livre</span>
              )}
              {blocked && (
                <span className="absolute inset-0 grid place-items-center bg-ink/40 backdrop-grayscale-[.6]">
                  <span className="grid size-7 place-items-center rounded-full bg-white/90 text-ink"><Lock size={13} /></span>
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function SlotLegend({ withApt }: { withApt?: boolean }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-muted">
      <span className="flex items-center gap-2"><span className="size-3 rounded-[3px] bg-[#eef1f6] ring-1 ring-line-strong" />Livre</span>
      <span className="flex items-center gap-2"><span className="size-3 rounded-[3px] bg-[#c9a47a]" />Com encomenda</span>
      {withApt && <span className="flex items-center gap-2"><span className="size-3 rounded-[3px] bg-[#c9a47a] ring-2 ring-accent" />Mesmo apartamento</span>}
      {withApt && <span className="flex items-center gap-2"><Lock size={12} />Outro apartamento</span>}
    </div>
  )
}
