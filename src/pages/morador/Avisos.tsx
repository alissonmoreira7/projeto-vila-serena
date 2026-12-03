import { useEffect } from 'react'
import { BellOff, Mail, MessageCircle, MessageSquareText, PackageCheck, PackageOpen, ShieldAlert, Smartphone } from 'lucide-react'
import { Badge, Card, CardHeader, Empty, PageHeader } from '../../components/ui'
import { toast } from '../../components/Toast'
import { useStore, useCurrentResident } from '../../lib/store'
import { fmtDateTime, fmtRelative, cx } from '../../lib/format'
import type { Channel } from '../../lib/types'

const CHANNELS: { id: Channel; label: string; icon: React.ReactNode }[] = [
  { id: 'app', label: 'App', icon: <Smartphone size={13} /> },
  { id: 'whatsapp', label: 'WhatsApp', icon: <MessageCircle size={13} /> },
  { id: 'sms', label: 'SMS', icon: <MessageSquareText size={13} /> },
  { id: 'email', label: 'E-mail', icon: <Mail size={13} /> },
]

export default function Avisos() {
  const me = useCurrentResident()!
  const notices = useStore((s) => s.notices)
  const markNoticesRead = useStore((s) => s.markNoticesRead)
  const setChannels = useStore((s) => s.setChannels)
  const mine = notices.filter((n) => n.residentId === me.id).sort((a, b) => b.at - a.at)

  useEffect(() => {
    const t = setTimeout(() => markNoticesRead(me.id), 1200)
    return () => clearTimeout(t)
  }, [mine.length, me.id, markNoticesRead])

  function toggle(c: Channel) {
    if (c === 'app') return toast.info('O app está sempre ativo', 'Os avisos sempre aparecem aqui.')
    const has = me.channels.includes(c)
    setChannels(me.id, has ? me.channels.filter((x) => x !== c) : [...me.channels, c])
    toast.ok(has ? `${CHANNELS.find((x) => x.id === c)?.label} desativado` : `${CHANNELS.find((x) => x.id === c)?.label} ativado`)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Avisos" />

      <Card className="mb-5">
        <CardHeader title="Onde quer receber" description={`Avisos para ${me.phone} · ${me.email}`} />
        <div className="grid grid-cols-2 gap-2 px-5 pb-5 pt-4 sm:grid-cols-4 sm:px-6">
          {CHANNELS.map((c) => {
            const on = me.channels.includes(c.id)
            return (
              <button key={c.id} onClick={() => toggle(c.id)} aria-pressed={on}
                className={cx('focus-ring flex items-center justify-between rounded-xl border px-3 py-2.5 text-[13.5px] font-semibold transition-colors',
                  on ? 'border-accent bg-accent text-white' : 'border-line-strong text-muted hover:border-ink/40')}>
                <span className="flex items-center gap-2">{c.icon}{c.label}</span>
                <span className={cx('h-4 w-7 rounded-full p-0.5 transition-colors', on ? 'bg-accent-bright' : 'bg-line-strong')}>
                  <span className={cx('block size-3 rounded-full bg-white transition-transform', on && 'translate-x-3')} />
                </span>
              </button>
            )
          })}
        </div>
      </Card>

      {mine.length === 0 ? (
        <Card><Empty icon={<BellOff />} title="Nenhum aviso ainda" /></Card>
      ) : (
        <ul className="space-y-2">
          {mine.map((n) => (
            <li key={n.id} className={cx('flex gap-3.5 rounded-2xl border bg-surface p-4', n.read ? 'border-line' : 'border-accent/30 ring-1 ring-accent/10')}>
              <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl',
                n.kind === 'chegada' ? 'bg-warn-soft text-warn' : n.kind === 'retirada' ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger')}>
                {n.kind === 'chegada' ? <PackageOpen size={18} /> : n.kind === 'retirada' ? <PackageCheck size={18} /> : <ShieldAlert size={18} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14.5px] font-semibold">{n.title}</p>
                  <span className="shrink-0 text-[12px] text-muted" title={fmtDateTime(n.at)}>{fmtRelative(n.at)}</span>
                </div>
                <p className="text-[13.5px] text-ink-soft">{n.body}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {n.channels.map((c) => {
                    const ch = CHANNELS.find((x) => x.id === c)!
                    return <Badge key={c} tone="neutral">{ch.icon}{ch.label}</Badge>
                  })}
                  {!n.read && <Badge tone="accent">novo</Badge>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
