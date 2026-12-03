import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CloudOff, FileText, LogOut, Menu, RefreshCw, Wifi, WifiOff, X } from 'lucide-react'
import { LogoFull, LogoMark } from './Logo'
import { useStore, isOnline, pendingSyncCount } from '../lib/store'
import { cx } from '../lib/format'

export interface NavItem {
  to: string
  label: string
  short?: string
  icon: ReactNode
  badge?: number
  end?: boolean
  mobile?: boolean
}

function ConnectionPanel() {
  const online = useStore(isOnline)
  const simOffline = useStore((s) => s.simOffline)
  const netOnline = useStore((s) => s.netOnline)
  const pending = useStore((s) => pendingSyncCount(s) + s.queuedNotices.length)
  const setSimOffline = useStore((s) => s.setSimOffline)

  return (
    <div className={cx('rounded-2xl px-3.5 py-3', online ? 'bg-white/10' : 'bg-white text-warn')}>
      <div className="flex items-center gap-2 text-[13px] font-semibold">
        <span className={cx('size-2 rounded-full', online ? 'bg-[#7ee2c4]' : 'bg-warn')} />
        {online ? 'Conectado' : 'Sem internet'}
        {online ? <Wifi size={14} className="ml-auto opacity-60" /> : <WifiOff size={14} className="ml-auto" />}
      </div>
      {(pending > 0 || !online) && (
        <p className={cx('mt-0.5 pl-4 text-[12px] leading-snug', online ? 'text-white/70' : 'text-warn/80')}>
          {online
            ? <span className="inline-flex items-center gap-1"><RefreshCw size={11} className="animate-spin" /> Sincronizando {pending}…</span>
            : pending ? `${pending} item(ns) aguardando envio.` : 'Registros salvos no aparelho.'}
        </p>
      )}
      <button
        onClick={() => setSimOffline(!simOffline)}
        disabled={!netOnline}
        className={cx('focus-ring mt-1 pl-4 text-[12px] font-medium underline-offset-2 hover:underline disabled:opacity-50',
          online ? 'text-white/70 hover:text-white' : 'text-warn')}
      >
        {simOffline ? 'Restabelecer conexão' : 'Simular queda de internet'}
      </button>
    </div>
  )
}

function SidebarContent({ nav, user, extra, onNavigate }: {
  nav: NavItem[]; user: { name: string; subtitle: string }; extra?: ReactNode; onNavigate?: () => void
}) {
  const logout = useStore((s) => s.logout)
  const navigate = useNavigate()
  return (
    <div className="flex h-full flex-col text-white">
      <div className="flex justify-center px-5 pb-4 pt-7">
        <LogoFull light className="h-[78px]" />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto py-5 pl-4" aria-label="Principal">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate}
            className={({ isActive }) => cx(
              'focus-ring group relative flex h-12 items-center gap-3 rounded-l-[18px] pl-4 pr-5 text-[14.5px] transition-colors',
              isActive ? 'nav-tab bg-paper font-semibold text-sidebar' : 'font-medium text-white/80 hover:text-white',
            )}>
            <span className="shrink-0">{n.icon}</span>
            <span className="flex-1 truncate">{n.label}</span>
            {!!n.badge && (
              <span className="font-plate min-w-5 rounded-full bg-[#ff7a9a] px-1.5 pt-px text-center text-[11px] font-bold leading-5 text-white">{n.badge}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-2.5 px-4 pb-5 pt-2">
        {extra}
        <ConnectionPanel />
        <NavLink to="/requisitos" onClick={onNavigate}
          className="focus-ring flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-white/70 hover:text-white">
          <FileText size={14} /> Requisitos
        </NavLink>
        <div className="flex items-center gap-3 border-t border-white/15 pt-3.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold">{user.name}</p>
            <p className="truncate text-[12px] text-white/65">{user.subtitle}</p>
          </div>
          <button onClick={() => { logout(); navigate('/login') }} title="Sair" aria-label="Sair"
            className="focus-ring grid size-8 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

export function AppShell({ nav, user, extra, bottomNav }: {
  nav: NavItem[]; user: { name: string; subtitle: string }; extra?: ReactNode; bottomNav?: boolean
}) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const online = useStore(isOnline)
  useEffect(() => setOpen(false), [location.pathname])
  const current = nav.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))
  const mobileNav = nav.filter((n) => n.mobile)

  return (
    <div className="min-h-dvh lg:flex lg:h-dvh lg:bg-sidebar">
      {/* Sidebar desktop */}
      <aside className="hidden w-[256px] shrink-0 lg:block">
        <SidebarContent nav={nav} user={user} extra={extra} />
      </aside>

      {/* Painel claro, encaixado na sidebar */}
      <div className="min-w-0 flex-1 bg-paper lg:overflow-y-auto lg:rounded-l-[40px]">

      {/* Topo mobile */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Abrir menu" className="focus-ring -ml-1 grid size-9 place-items-center rounded-lg hover:bg-ink/5">
          <Menu size={20} />
        </button>
        <LogoMark className="h-7" />
        <p className="flex-1 truncate text-[15px] font-semibold">{current?.label ?? 'Vila Serena'}</p>
        {!online && <span className="flex items-center gap-1 rounded-full bg-warn-soft px-2 py-1 text-[11.5px] font-semibold text-warn"><CloudOff size={13} /> Offline</span>}
      </header>

      {/* Drawer mobile */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="anim-fade absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <aside className="anim-slide absolute inset-y-0 left-0 w-[284px] max-w-[85vw] bg-sidebar shadow-2xl">
            <button onClick={() => setOpen(false)} aria-label="Fechar menu"
              className="focus-ring absolute right-3 top-5 z-10 grid size-8 place-items-center rounded-lg text-white/80 hover:bg-white/10"><X size={18} /></button>
            <SidebarContent nav={nav} user={user} extra={extra} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      {/* Barra offline desktop */}
      {!online && (
        <div className="sticky top-0 z-20 hidden items-center justify-center gap-2 bg-warn-soft px-4 py-2 text-[13px] font-medium text-warn lg:flex">
          <CloudOff size={15} /> Sem internet. Tudo será sincronizado quando a conexão voltar.
        </div>
      )}

      <main className={cx('mx-auto w-full max-w-[1240px] px-4 pb-12 pt-6 sm:px-6 lg:px-14 lg:pt-10', bottomNav && 'pb-28 lg:pb-10')}>
        <Outlet />
      </main>
      </div>

      {/* Navegação inferior (app do morador no celular) */}
      {bottomNav && (
        <nav className="fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
          style={{ gridTemplateColumns: `repeat(${mobileNav.length}, minmax(0, 1fr))` }} aria-label="Atalhos">
          {mobileNav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold',
                isActive ? 'text-accent' : 'text-faint')}>
              {({ isActive }) => (<>
                {isActive && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />}
                <span className="relative">
                  {n.icon}
                  {!!n.badge && <span className="absolute -right-2 -top-1 size-2 rounded-full bg-danger ring-2 ring-surface" />}
                </span>
                {n.short ?? n.label}
              </>)}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
