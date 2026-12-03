import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import {
  Bell, History, KeyRound, LayoutDashboard, LayoutGrid, Package, PackageCheck, PackagePlus, Search, ShieldAlert, UserCheck, UserRoundPlus, Users,
} from 'lucide-react'
import { AppShell, type NavItem } from './components/AppShell'
import { InstallApp } from './components/InstallApp'
import { Toaster, toast } from './components/Toast'
import { useStore, isOnline, pendingSyncCount, useCurrentResident } from './lib/store'
import Login from './pages/Login'
import Requisitos from './pages/Requisitos'
import Painel from './pages/portaria/Painel'
import Registrar from './pages/portaria/Registrar'
import Lacunas from './pages/portaria/Lacunas'
import Entregar from './pages/portaria/Entregar'
import Contingencia from './pages/portaria/Contingencia'
import Encomendas from './pages/portaria/Encomendas'
import Moradores from './pages/portaria/Moradores'
import MinhasEncomendas from './pages/morador/MinhasEncomendas'
import Avisos from './pages/morador/Avisos'
import Tokens from './pages/morador/Tokens'
import Historico from './pages/morador/Historico'
import Familia from './pages/morador/Familia'
import Seguranca from './pages/morador/Seguranca'

/** Acompanha a conexão real e sincroniza a fila offline quando a internet volta (RNF-011). */
function useConnectivity() {
  const setNetOnline = useStore((s) => s.setNetOnline)
  const online = useStore(isOnline)
  const pending = useStore((s) => pendingSyncCount(s) + s.queuedNotices.length)

  useEffect(() => {
    const up = () => setNetOnline(true)
    const down = () => setNetOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [setNetOnline])

  useEffect(() => {
    if (!online || !pending) return
    const t = setTimeout(() => {
      const n = useStore.getState().syncPending()
      toast.ok('Conexão restabelecida', n ? `${n} registro(s) enviados à nuvem e avisos disparados.` : 'Avisos pendentes enviados.')
    }, 1400)
    return () => clearTimeout(t)
  }, [online, pending])
}

function PortariaLayout() {
  const session = useStore((s) => s.session)
  const alerts = useStore((s) => s.alerts.filter((a) => !a.seen).length)
  if (session?.kind !== 'portaria') return <Navigate to="/login" replace />
  const nav: NavItem[] = [
    { to: '/portaria', label: 'Painel', icon: <LayoutDashboard size={18} />, end: true, badge: alerts },
    { to: '/portaria/registrar', label: 'Registrar encomenda', icon: <PackagePlus size={18} /> },
    { to: '/portaria/lacunas', label: 'Lacunas', icon: <LayoutGrid size={18} /> },
    { to: '/portaria/entregar', label: 'Entregar encomenda', icon: <PackageCheck size={18} /> },
    { to: '/portaria/contingencia', label: 'Retirada manual', icon: <UserCheck size={18} /> },
    { to: '/portaria/encomendas', label: 'Buscar e histórico', icon: <Search size={18} />, badge: undefined },
    { to: '/portaria/moradores', label: 'Moradores', icon: <UserRoundPlus size={18} /> },
  ]
  return <AppShell nav={nav} user={{ name: session.name, subtitle: `Portaria, ${session.operator}` }} />
}

function MoradorLayout() {
  const session = useStore((s) => s.session)
  const me = useCurrentResident()
  const unread = useStore((s) => s.notices.filter((n) => n.residentId === me?.id && !n.read).length)
  const pending = useStore((s) => s.packages.filter((p) => p.aptId === me?.aptId && p.status === 'aguardando').length)
  if (session?.kind !== 'morador' || !me || !me.active) return <Navigate to="/login" replace />
  const nav: NavItem[] = [
    { to: '/morador', label: 'Minhas encomendas', short: 'Início', icon: <Package size={19} />, end: true, badge: pending, mobile: true },
    { to: '/morador/avisos', label: 'Avisos', icon: <Bell size={19} />, badge: unread, mobile: true },
    { to: '/morador/autorizar', label: 'Autorizar retirada', short: 'Tokens', icon: <KeyRound size={19} />, mobile: true },
    { to: '/morador/historico', label: 'Histórico', icon: <History size={19} /> },
    { to: '/morador/familia', label: 'Minha família', short: 'Família', icon: <Users size={19} />, mobile: true },
    { to: '/morador/seguranca', label: 'Segurança', icon: <ShieldAlert size={19} />, badge: me.blocked ? 1 : 0 },
  ]
  return (
    <AppShell bottomNav nav={nav} extra={<InstallApp />}
      user={{ name: me.name, subtitle: `Apto ${me.aptId} · ${me.role === 'titular' ? 'Titular' : 'Dependente'}` }} />
  )
}

function Home() {
  const session = useStore((s) => s.session)
  if (session?.kind === 'portaria') return <Navigate to="/portaria" replace />
  if (session?.kind === 'morador') return <Navigate to="/morador" replace />
  return <Navigate to="/login" replace />
}

export default function App() {
  useConnectivity()
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/requisitos" element={<Requisitos />} />
        <Route path="/portaria" element={<PortariaLayout />}>
          <Route index element={<Painel />} />
          <Route path="registrar" element={<Registrar />} />
          <Route path="lacunas" element={<Lacunas />} />
          <Route path="entregar" element={<Entregar />} />
          <Route path="contingencia" element={<Contingencia />} />
          <Route path="encomendas" element={<Encomendas />} />
          <Route path="moradores" element={<Moradores />} />
        </Route>
        <Route path="/morador" element={<MoradorLayout />}>
          <Route index element={<MinhasEncomendas />} />
          <Route path="avisos" element={<Avisos />} />
          <Route path="autorizar" element={<Tokens />} />
          <Route path="historico" element={<Historico />} />
          <Route path="familia" element={<Familia />} />
          <Route path="seguranca" element={<Seguranca />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </>
  )
}
