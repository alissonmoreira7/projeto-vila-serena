import { useId, useMemo, useRef, useState } from 'react'
import { Building2, Search, X } from 'lucide-react'
import type { Apartment, Resident } from '../lib/types'
import { cx } from '../lib/format'

export interface Recipient {
  aptId: string
  residentId?: string
}

type Option =
  | { kind: 'resident'; key: string; resident: Resident }
  | { kind: 'apt'; key: string; apt: Apartment }

/** Remove acentos e caixa: "joão" encontra "Joao", "JOÃO"… */
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/**
 * Select com busca para o destinatário (RF-002). O porteiro digita o nome falado pelo entregador
 * (ou o número do apartamento) e escolhe na lista; o apartamento é preenchido automaticamente.
 */
export function RecipientPicker({ value, onChange, residents, apartments, error }: {
  value: Recipient | null
  onChange: (v: Recipient | null) => void
  residents: Resident[]
  apartments: Apartment[]
  error?: string
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  const options = useMemo<Option[]>(() => {
    const q = norm(query)
    const digits = q.replace(/\D/g, '')
    const res = residents
      .filter((r) => r.active)
      .filter((r) => {
        if (!q) return true
        const words = norm(r.name)
        return words.includes(q) || words.split(' ').some((w) => w.startsWith(q)) || (digits && r.aptId.startsWith(digits))
      })
      .sort((a, b) => {
        // quem começa com o termo vem primeiro
        const sa = norm(a.name).startsWith(q) ? 0 : 1
        const sb = norm(b.name).startsWith(q) ? 0 : 1
        return sa - sb || a.name.localeCompare(b.name, 'pt-BR')
      })
      .map<Option>((r) => ({ kind: 'resident', key: r.id, resident: r }))
    const apts = digits
      ? apartments.filter((a) => a.id.startsWith(digits)).map<Option>((a) => ({ kind: 'apt', key: 'apt-' + a.id, apt: a }))
      : []
    return [...res, ...apts]
  }, [query, residents, apartments])

  const selectedResident = value?.residentId ? residents.find((r) => r.id === value.residentId) : undefined

  function choose(o: Option) {
    onChange(o.kind === 'resident' ? { aptId: o.resident.aptId, residentId: o.resident.id } : { aptId: o.apt.id })
    setQuery('')
    setOpen(false)
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, options.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter' && open && options[active]) { e.preventDefault(); choose(options[active]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  // Selecionado: mostra um cartão com o destinatário e opção de trocar
  if (value) {
    return (
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-ink-soft">Destinatário</p>
        <div className="flex items-center gap-3 rounded-xl border border-ink bg-surface px-3 py-2.5">
          {!selectedResident && (
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong"><Building2 size={17} /></span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{selectedResident ? selectedResident.name : `Apto ${value.aptId}`}</p>
            <p className="text-[12.5px] text-muted">
              {selectedResident
                ? `Apto ${value.aptId} · ${selectedResident.role === 'titular' ? 'titular' : 'dependente'}`
                : 'Sem morador específico: todos os moradores do apto'}
            </p>
          </div>
          <span className="tnum rounded-lg bg-paper px-2.5 py-1 text-[15px] font-bold">{value.aptId}</span>
          <button type="button" onClick={() => { onChange(null); setTimeout(() => inputRef.current?.focus(), 0) }}
            className="focus-ring grid size-8 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink" aria-label="Trocar destinatário">
            <X size={17} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <label htmlFor={listId + '-input'} className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Destinatário</label>
      <div className="relative">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
        <input
          id={listId + '-input'}
          ref={inputRef}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKey}
          placeholder="Digite o nome do morador ou o nº do apto"
          className={cx('h-12 w-full rounded-xl border bg-surface pl-10 pr-3.5 text-[15px] placeholder:text-faint focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10',
            error ? 'border-danger' : 'border-line-strong')}
        />
      </div>

      {open && (
        <ul id={listId} role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-[0_16px_40px_-16px_rgba(11,35,64,.35)]">
          {options.length === 0 && (
            <li className="px-3 py-4 text-center text-[13.5px] text-muted">
              Nenhum morador com "{query}". Tente outra grafia ou o número do apartamento.
            </li>
          )}
          {options.map((o, i) => (
            <li key={o.key} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); choose(o) }}
              onMouseEnter={() => setActive(i)}
              className={cx('flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2', i === active && 'bg-paper')}>
              {o.kind === 'resident' ? (<>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium">{o.resident.name}</span>
                  <span className="block text-[12px] text-muted">{o.resident.role === 'titular' ? 'Titular' : 'Dependente'}</span>
                </span>
                <span className="tnum rounded-md bg-ink/[0.06] px-2 py-0.5 text-[12.5px] font-bold text-ink-soft">Apto {o.resident.aptId}</span>
              </>) : (<>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper text-muted"><Building2 size={15} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-medium">Apto {o.apt.id}</span>
                  <span className="block text-[12px] text-muted">{o.apt.floor}º andar · sem morador específico</span>
                </span>
              </>)}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-1.5 text-[12.5px] font-medium text-danger">{error}</p>}
    </div>
  )
}
