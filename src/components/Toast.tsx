import { create } from 'zustand'
import { AlertTriangle, Check, Info, X } from 'lucide-react'
import { cx } from '../lib/format'

type Tone = 'ok' | 'error' | 'info'
interface ToastItem { id: number; tone: Tone; title: string; text?: string }

const useToasts = create<{ items: ToastItem[]; push: (t: Omit<ToastItem, 'id'>) => void; remove: (id: number) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random()
    set((s) => ({ items: [...s.items.slice(-3), { ...t, id }] }))
    setTimeout(() => set((s) => ({ items: s.items.filter((i) => i.id !== id) })), t.tone === 'error' ? 6000 : 4200)
  },
  remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}))

export const toast = {
  ok: (title: string, text?: string) => useToasts.getState().push({ tone: 'ok', title, text }),
  error: (title: string, text?: string) => useToasts.getState().push({ tone: 'error', title, text }),
  info: (title: string, text?: string) => useToasts.getState().push({ tone: 'info', title, text }),
}

export function Toaster() {
  const { items, remove } = useToasts()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} role="status"
          className="anim-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-[0_12px_32px_-12px_rgba(0,0,0,.45)]">
          <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full',
            t.tone === 'ok' && 'bg-accent-bright text-ink', t.tone === 'error' && 'bg-danger', t.tone === 'info' && 'bg-white/15')}>
            {t.tone === 'ok' ? <Check size={12} strokeWidth={3} /> : t.tone === 'error' ? <AlertTriangle size={11} strokeWidth={2.5} /> : <Info size={12} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold">{t.title}</p>
            {t.text && <p className="mt-0.5 text-[13px] text-white/70">{t.text}</p>}
          </div>
          <button onClick={() => remove(t.id)} className="text-white/50 hover:text-white" aria-label="Fechar"><X size={16} /></button>
        </div>
      ))}
    </div>
  )
}
