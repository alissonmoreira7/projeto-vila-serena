import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeSeed } from './mock'
import type {
  Apartment, Channel, DeliveryMethod, LogEvent, Notice, NoticeKind, PortariaAlert, Pkg, Resident, Result,
  RevokedQr, Session, SlotMeta, Token, TokenStatus,
} from './types'
import { fmtDateTime } from './format'

const uid = (p = '') => p + Math.random().toString(36).slice(2, 10)
const ok = <T,>(data: T): Result<T> => ({ ok: true, data })
const fail = <T = never,>(error: string): Result<T> => ({ ok: false, error })

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomCode = (len: number) => Array.from({ length: len }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

/* ------------------------------------------------------------------ */
/* Helpers puros (também usados pelas telas)                            */
/* ------------------------------------------------------------------ */

export function tokenStatus(t: Token, now = Date.now()): TokenStatus {
  if (t.usedAt) return 'usado'
  if (t.revokedAt) return 'revogado'
  if (now > t.expiresAt) return 'expirado'
  return 'ativo'
}

/** Apartamento que ocupa a lacuna (ou null se livre) */
export function slotOccupant(packages: Pkg[], slotId: number) {
  return packages.find((p) => p.status === 'aguardando' && p.slotId === slotId)?.aptId ?? null
}

export function isOnline(s: { netOnline: boolean; simOffline: boolean }) {
  return s.netOnline && !s.simOffline
}

export function pendingSyncCount(s: { packages: Pkg[]; queuedNotices: Notice[] }) {
  return s.packages.filter((p) => !p.synced).length
}

export function locationLabel(p: Pkg) {
  return p.slotId == null ? 'Área de transição' : `Lacuna ${p.slotId}`
}

export const methodLabel: Record<DeliveryMethod, string> = {
  qr: 'QR Code do morador',
  token: 'Token de uso único',
  manual: 'Retirada manual (contingência)',
}

/* ------------------------------------------------------------------ */

export type CredentialCheck =
  | { kind: 'qr'; resident: Resident; aptId: string; packages: Pkg[]; holder: string }
  | { kind: 'token'; token: Token; aptId: string; packages: Pkg[]; holder: string }

export type CredentialResult = { ok: true; data: CredentialCheck } | { ok: false; error: string; blocked?: boolean }

interface Data {
  apartments: Apartment[]
  residents: Resident[]
  slots: number[]
  slotMeta: Record<number, SlotMeta>
  packages: Pkg[]
  tokens: Token[]
  notices: Notice[]
  queuedNotices: Notice[]
  alerts: PortariaAlert[]
  log: LogEvent[]
  revokedQrs: Record<string, RevokedQr>
  seq: number
}

interface State extends Data {
  session: Session
  simOffline: boolean
  netOnline: boolean

  login: (s: Session) => void
  logout: () => void
  setSimOffline: (v: boolean) => void
  setNetOnline: (v: boolean) => void
  syncPending: () => number
  resetDemo: () => void

  registerPackage: (i: { code: string; carrier: string; aptId: string; recipientId?: string; slotId: number | null; photoIn: string }) => Result<Pkg>
  moveToSlot: (pkgId: string, slotId: number) => Result
  addSlot: (i: { name: string; width: number; height: number; depth: number }) => Result<SlotMeta>
  validateCredential: (raw: string, expectedPkgId?: string) => CredentialResult
  deliver: (i: {
    pkgIds: string[]; method: DeliveryMethod; photoOut: string; residentId?: string; tokenCode?: string
  }) => Result<{ freedSlots: number[] }>

  registerTitular: (d: { name: string; aptId: string; phone: string; email: string }) => Result<Resident>
  addDependent: (actorId: string, d: { name: string; phone: string; email: string }) => Result<Resident>
  updateResident: (actorId: string, targetId: string, d: { name: string; phone: string; email: string }) => Result
  removeResident: (actorId: string, targetId: string) => Result
  setChannels: (residentId: string, channels: Channel[]) => void

  generateToken: (residentId: string, pkgId: string, recipientName: string, hours: number) => Result<Token>
  revokeToken: (residentId: string, code: string) => Result
  emergencyBlock: (residentId: string) => Result
  registerNewDevice: (residentId: string, device: string) => Result<string>
  openSupportTicket: (residentId: string, text: string) => Result

  markNoticesRead: (residentId: string) => void
  markAlertsSeen: () => void
  dismissAlert: (id: string) => void
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const operator = () => {
        const s = get().session
        return s?.kind === 'portaria' ? s.operator : 'portaria'
      }

      const logEvent = (action: string, actor: string, packageId?: string): LogEvent => ({
        id: uid('e'), at: Date.now(), actor, action, packageId,
      })

      /** Cria avisos para todos os moradores ativos do apto. Offline: ficam na fila. */
      const notifyApt = (aptId: string, kind: NoticeKind, title: string, body: string, packageId?: string) => {
        const s = get()
        const list: Notice[] = s.residents
          .filter((r) => r.aptId === aptId && r.active)
          .map((r) => ({ id: uid('n'), residentId: r.id, packageId, kind, title, body, channels: r.channels, at: Date.now(), read: false }))
        if (isOnline(s)) set({ notices: [...list, ...s.notices] })
        else set({ queuedNotices: [...s.queuedNotices, ...list] })
        return list.length
      }

      const notifyArrival = (p: Pkg, slotId: number) =>
        notifyApt(p.aptId, 'chegada', `Encomenda ${p.carrier} na portaria`,
          `${p.recipientName ? `Para ${p.recipientName}. ` : ''}O pacote ${p.id} já está guardado na Lacuna ${slotId}. Pode descer para retirar.`, p.id)

      const pushAlert = (kind: PortariaAlert['kind'], title: string, body: string) =>
        set((s) => ({ alerts: [{ id: uid('a'), kind, title, body, at: Date.now(), seen: false }, ...s.alerts] }))

      return {
        ...makeSeed(),
        session: null,
        simOffline: false,
        netOnline: typeof navigator === 'undefined' ? true : navigator.onLine,

        login: (session) => set({ session }),
        logout: () => set({ session: null }),
        setSimOffline: (v) => set({ simOffline: v }),
        setNetOnline: (v) => set({ netOnline: v }),

        syncPending: () => {
          const s = get()
          const count = pendingSyncCount(s)
          if (!count && !s.queuedNotices.length) return 0
          const at = Date.now()
          set({
            packages: s.packages.map((p) => (p.synced ? p : { ...p, synced: true })),
            notices: [...s.queuedNotices.map((n) => ({ ...n, at })), ...s.notices],
            queuedNotices: [],
            log: [logEvent(`Sincronizou ${count} registro(s) feitos offline e enviou ${s.queuedNotices.length} aviso(s)`, 'sistema'), ...s.log],
          })
          return count
        },

        resetDemo: () => set({ ...makeSeed(), simOffline: false }),

        /* ---------------- Portaria: entrada ---------------- */

        registerPackage: ({ code, carrier, aptId, recipientId, slotId, photoIn }) => {
          const s = get()
          const clean = code.trim().toUpperCase()
          if (!clean) return fail('Informe o código do pacote (leitura pela câmera ou digitação).')
          if (!carrier.trim()) return fail('Informe a transportadora ou plataforma de origem.')
          if (!s.apartments.some((a) => a.id === aptId)) return fail('Selecione um apartamento cadastrado.')
          const recipient = recipientId ? s.residents.find((r) => r.id === recipientId && r.active) : undefined
          if (recipientId && (!recipient || recipient.aptId !== aptId)) return fail('O morador escolhido não pertence a esse apartamento.')
          if (!photoIn) return fail('A foto do volume é obrigatória para concluir a triagem.')
          if (s.packages.some((p) => p.code === clean && p.status === 'aguardando'))
            return fail(`Já existe uma encomenda aguardando retirada com o código ${clean}.`)
          if (slotId != null) {
            const occ = slotOccupant(s.packages, slotId)
            if (occ && occ !== aptId) return fail(`A Lacuna ${slotId} está ocupada pelo Apto ${occ}. Escolha outra lacuna.`)
          }
          const seq = s.seq + 1
          const pkg: Pkg = {
            id: `A${String(seq).padStart(2, '0')}`,
            code: clean,
            carrier: carrier.trim(),
            aptId,
            recipientId: recipient?.id,
            recipientName: recipient?.name,
            slotId,
            receivedAt: Date.now(),
            receivedBy: operator(),
            photoIn,
            status: 'aguardando',
            synced: isOnline(s),
          }
          const where = slotId == null ? 'na área de transição' : `na Lacuna ${slotId}`
          set({
            seq,
            packages: [pkg, ...s.packages],
            log: [
              logEvent(`Alocou ${pkg.id} ${where}`, pkg.receivedBy, pkg.id),
              logEvent(`Registrou ${pkg.id} (${pkg.carrier}) para ${recipient ? `${recipient.name}, ` : ''}Apto ${aptId} com foto de entrada`, pkg.receivedBy, pkg.id),
              ...s.log,
            ],
          })
          // RF-008 / US-003: o aviso só sai depois de código + apto + foto + lacuna física.
          // Na área de transição o aviso espera a alocação em uma lacuna (moveToSlot).
          if (slotId != null) notifyArrival(pkg, slotId)
          return ok(pkg)
        },

        addSlot: ({ name, width, height, depth }) => {
          const s = get()
          const clean = name.trim()
          if (!clean) return fail('Informe o nome da lacuna.')
          if (Object.values(s.slotMeta).some((m) => m.name.toLowerCase() === clean.toLowerCase())) return fail('Já existe uma lacuna com esse nome.')
          for (const [label, v] of [['Largura', width], ['Altura', height], ['Profundidade', depth]] as const) {
            if (!Number.isFinite(v) || v <= 0) return fail(`${label} deve ser maior que zero.`)
            if (v > 300) return fail(`${label} acima de 300 cm. Confira a medida.`)
          }
          const id = Math.max(0, ...s.slots) + 1
          const meta: SlotMeta = { id, name: clean, width, height, depth }
          set({
            slots: [...s.slots, id],
            slotMeta: { ...s.slotMeta, [id]: meta },
            log: [logEvent(`Cadastrou ${clean} (${width} × ${height} × ${depth} cm)`, operator()), ...s.log],
          })
          return ok(meta)
        },

        moveToSlot: (pkgId, slotId) => {
          const s = get()
          const p = s.packages.find((x) => x.id === pkgId)
          if (!p || p.status !== 'aguardando') return fail('Encomenda não encontrada.')
          const occ = slotOccupant(s.packages, slotId)
          if (occ && occ !== p.aptId) return fail(`A Lacuna ${slotId} está ocupada pelo Apto ${occ}.`)
          set({
            packages: s.packages.map((x) => (x.id === pkgId ? { ...x, slotId } : x)),
            log: [logEvent(`Moveu ${pkgId} para a Lacuna ${slotId}`, operator(), pkgId), ...s.log],
          })
          if (p.slotId == null) notifyArrival({ ...p, slotId }, slotId)
          else notifyApt(p.aptId, 'chegada', `Encomenda ${p.id} mudou de lugar`, `Agora está na Lacuna ${slotId}.`, p.id)
          return ok(undefined)
        },

        /* ---------------- Portaria: validação ---------------- */

        validateCredential: (raw, expectedPkgId) => {
          const s = get()
          const code = raw.trim().toUpperCase()
          if (!code) return { ok: false, error: 'Leia o QR Code ou digite o token.' }
          const expected = expectedPkgId ? s.packages.find((p) => p.id === expectedPkgId) : undefined

          const tk = s.tokens.find((t) => t.code === code)
          if (tk) {
            const st = tokenStatus(tk)
            if (st === 'usado') return { ok: false, error: `Token já utilizado em ${fmtDateTime(tk.usedAt!)}. Cada token vale para uma única retirada.` }
            if (st === 'expirado') return { ok: false, error: `Token expirado em ${fmtDateTime(tk.expiresAt)}. Peça ao morador um novo token.` }
            if (st === 'revogado') {
              if (tk.revokedReason === 'bloqueio') {
                pushAlert('tentativa', 'Tentativa com token bloqueado', `Token ${tk.code} (Apto ${tk.aptId}) foi apresentado após bloqueio emergencial.`)
                return { ok: false, blocked: true, error: 'Token revogado por bloqueio emergencial do morador. Não entregue o volume.' }
              }
              return { ok: false, error: 'Este token foi cancelado pelo morador.' }
            }
            const pkg = s.packages.find((p) => p.id === tk.packageId)
            if (!pkg || pkg.status !== 'aguardando') return { ok: false, error: 'A encomenda deste token já foi entregue.' }
            if (expected && expected.id !== pkg.id)
              return { ok: false, error: `Este token autoriza somente a encomenda ${pkg.id}, não a ${expected.id}.` }
            return { ok: true, data: { kind: 'token', token: tk, aptId: pkg.aptId, packages: [pkg], holder: tk.recipientName } }
          }

          const revoked = s.revokedQrs[code]
          if (revoked) {
            const r = s.residents.find((x) => x.id === revoked.residentId)
            if (revoked.reason === 'bloqueio') {
              pushAlert('tentativa', 'QR Code bloqueado apresentado',
                `Alguém tentou usar o QR antigo de ${r?.name ?? 'morador'} (Apto ${r?.aptId}). O aparelho foi reportado como perdido ou roubado.`)
              return { ok: false, blocked: true, error: `QR Code bloqueado: ${r?.name} reportou perda ou roubo do celular. Não entregue o volume.` }
            }
            return { ok: false, error: 'QR Code desativado: este morador foi desvinculado do apartamento.' }
          }

          const r = s.residents.find((x) => x.qrCode === code)
          if (r) {
            if (!r.active) return { ok: false, error: 'Morador desvinculado do apartamento.' }
            if (r.blocked) {
              pushAlert('tentativa', 'Conta bloqueada apresentada', `${r.name} (Apto ${r.aptId}) está com bloqueio emergencial ativo.`)
              return { ok: false, blocked: true, error: `A conta de ${r.name} está bloqueada. Não entregue o volume.` }
            }
            if (expected && expected.aptId !== r.aptId)
              return { ok: false, error: `Credencial do Apto ${r.aptId} não pode retirar encomenda do Apto ${expected.aptId}.` }
            const pkgs = expected ? [expected] : s.packages.filter((p) => p.aptId === r.aptId && p.status === 'aguardando')
            if (!pkgs.length) return { ok: false, error: `QR válido, mas não há encomendas aguardando para o Apto ${r.aptId}.` }
            return { ok: true, data: { kind: 'qr', resident: r, aptId: r.aptId, packages: pkgs, holder: r.name } }
          }

          return { ok: false, error: 'Código não reconhecido. Confira o QR Code ou o token.' }
        },

        /* ---------------- Portaria: baixa ---------------- */

        deliver: ({ pkgIds, method, photoOut, residentId, tokenCode }) => {
          const s = get()
          if (!pkgIds.length) return fail('Selecione ao menos uma encomenda.')
          const pkgs = s.packages.filter((p) => pkgIds.includes(p.id))
          if (pkgs.some((p) => p.status !== 'aguardando')) return fail('Uma das encomendas já foi entregue.')
          let deliveredTo = ''
          if (method === 'manual' || method === 'qr') {
            const r = s.residents.find((x) => x.id === residentId)
            if (!r) return fail('Selecione o morador cadastrado que está recebendo.')
            if (pkgs.some((p) => p.aptId !== r.aptId)) return fail('O morador não pertence ao apartamento da encomenda.')
            if (method === 'qr' && r.blocked) return fail('Conta bloqueada.')
            deliveredTo = r.name
          }
          let token: Token | undefined
          if (method === 'token') {
            token = s.tokens.find((t) => t.code === tokenCode)
            if (!token || tokenStatus(token) !== 'ativo') return fail('Token inválido, usado ou expirado.')
            if (pkgIds.length !== 1 || pkgIds[0] !== token.packageId)
              return fail(`Este token autoriza somente a encomenda ${token.packageId}.`)
            deliveredTo = `${token.recipientName}, terceiro autorizado`
          }
          if (!photoOut) return fail('A foto de entrega é obrigatória para concluir a baixa.')

          const at = Date.now()
          const op = operator()
          const freedSlots = [...new Set(pkgs.map((p) => p.slotId).filter((x): x is number => x != null))]
          const online = isOnline(s)
          set({
            packages: s.packages.map((p) =>
              pkgIds.includes(p.id)
                ? { ...p, status: 'entregue', deliveredAt: at, deliveredBy: op, deliveredTo, deliveredToResidentId: residentId,
                    method, tokenCode, photoOut, synced: online && p.synced }
                : p,
            ),
            tokens: s.tokens.map((t) => (t.code === tokenCode ? { ...t, usedAt: at } : t)),
            log: [
              ...pkgs.map((p) => logEvent(
                `Entregou ${p.id} para ${deliveredTo} (${methodLabel[method]}) com foto de entrega. ${locationLabel(p)} liberada`, op, p.id)),
              ...s.log,
            ],
          })
          for (const p of pkgs) {
            notifyApt(p.aptId, 'retirada', `Encomenda ${p.id} retirada`, `Retirada por ${deliveredTo} em ${fmtDateTime(at)}.`, p.id)
          }
          return ok({ freedSlots })
        },

        /* ---------------- Morador: família ---------------- */

        registerTitular: (d) => {
          const s = get()
          if (s.session?.kind !== 'portaria') return fail('Somente a portaria cadastra o morador titular.')
          const name = d.name.trim()
          const email = d.email.trim().toLowerCase()
          if (!name) return fail('Informe o nome do morador.')
          if (!s.apartments.some((a) => a.id === d.aptId)) return fail('Escolha o apartamento.')
          const current = s.residents.find((r) => r.aptId === d.aptId && r.role === 'titular' && r.active)
          if (current) return fail(`O Apto ${d.aptId} já tem titular (${current.name}). A família é cadastrada por ele no app.`)
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Informe um e-mail válido para o primeiro acesso.')
          if (s.residents.some((r) => r.active && r.email.toLowerCase() === email)) return fail('Este e-mail já está cadastrado.')
          const phone = d.phone.replace(/\D/g, '')
          if (phone && phone.length < 10) return fail('Celular incompleto. Use DDD + número.')
          const r: Resident = {
            id: uid('r-'), name, aptId: d.aptId, role: 'titular', phone: d.phone.trim(), email,
            channels: phone ? ['app', 'whatsapp'] : ['app'], qrCode: `VS${d.aptId}-${randomCode(4)}`, device: 'Aguardando primeiro acesso',
            active: true, blocked: false,
          }
          set({ residents: [...s.residents, r], log: [logEvent(`Cadastrou ${name} como titular do Apto ${d.aptId}`, operator()), ...s.log] })
          return ok(r)
        },

        addDependent: (actorId, d) => {
          const s = get()
          const actor = s.residents.find((r) => r.id === actorId)
          if (!actor || actor.role !== 'titular') return fail('Somente o morador titular pode cadastrar moradores.')
          if (!d.name.trim()) return fail('Informe o nome do morador.')
          const r: Resident = {
            id: uid('r-'), name: d.name.trim(), aptId: actor.aptId, role: 'dependente', phone: d.phone.trim(), email: d.email.trim(),
            channels: ['app'], qrCode: `VS${actor.aptId}-${randomCode(4)}`, device: 'Aguardando primeiro acesso',
            active: true, blocked: false,
          }
          set({ residents: [...s.residents, r], log: [logEvent(`Vinculou ${r.name} como dependente do Apto ${actor.aptId}`, actor.name), ...s.log] })
          return ok(r)
        },

        updateResident: (actorId, targetId, d) => {
          const s = get()
          const actor = s.residents.find((r) => r.id === actorId)
          const target = s.residents.find((r) => r.id === targetId)
          if (!actor || !target) return fail('Morador não encontrado.')
          if (actor.aptId !== target.aptId) return fail('Você só pode gerenciar moradores do seu apartamento.')
          if (actor.role !== 'titular' && actor.id !== target.id) return fail('Somente o titular pode editar outros moradores.')
          if (!d.name.trim()) return fail('Informe o nome.')
          set({ residents: s.residents.map((r) => (r.id === targetId ? { ...r, name: d.name.trim(), phone: d.phone, email: d.email } : r)) })
          return ok(undefined)
        },

        removeResident: (actorId, targetId) => {
          const s = get()
          const actor = s.residents.find((r) => r.id === actorId)
          const target = s.residents.find((r) => r.id === targetId)
          if (!actor || !target) return fail('Morador não encontrado.')
          if (actor.role !== 'titular') return fail('Recusado: um morador dependente não pode remover moradores, nem o titular da unidade.')
          if (target.aptId !== actor.aptId) return fail('Você só pode gerenciar moradores do seu apartamento.')
          if (target.role === 'titular') return fail('O titular não pode ser removido por aqui. Fale com a administração.')
          const at = Date.now()
          set({
            residents: s.residents.map((r) => (r.id === targetId ? { ...r, active: false } : r)),
            revokedQrs: { ...s.revokedQrs, [target.qrCode]: { residentId: target.id, reason: 'desvinculado' } },
            tokens: s.tokens.map((t) => (t.createdBy === targetId && tokenStatus(t) === 'ativo' ? { ...t, revokedAt: at, revokedReason: 'desvinculado' } : t)),
            log: [logEvent(`Desvinculou ${target.name} do Apto ${target.aptId}; QR Code e tokens invalidados`, actor.name), ...s.log],
          })
          return ok(undefined)
        },

        setChannels: (residentId, channels) =>
          set((s) => ({ residents: s.residents.map((r) => (r.id === residentId ? { ...r, channels: ['app', ...channels.filter((c) => c !== 'app')] } : r)) })),

        /* ---------------- Morador: tokens ---------------- */

        generateToken: (residentId, pkgId, recipientName, hours) => {
          const s = get()
          const r = s.residents.find((x) => x.id === residentId)
          if (!r) return fail('Morador não encontrado.')
          if (r.role !== 'titular') return fail('Somente o morador titular pode gerar tokens para terceiros.')
          if (r.blocked) return fail('Sua conta está bloqueada. Libere um novo aparelho em Segurança.')
          const pkg = s.packages.find((p) => p.id === pkgId)
          if (!pkg || pkg.aptId !== r.aptId) return fail('Escolha uma encomenda do seu apartamento.')
          if (pkg.status !== 'aguardando') return fail('Essa encomenda já foi retirada.')
          if (!recipientName.trim()) return fail('Diga quem vai retirar (nome ou apelido).')
          if (!Number.isFinite(hours) || hours <= 0 || hours > 72) return fail('A validade do token deve ser de 1 a 72 horas.')
          const at = Date.now()
          const token: Token = {
            code: `TK-${randomCode(6)}`, packageId: pkgId, aptId: r.aptId, createdBy: r.id, recipientName: recipientName.trim(),
            createdAt: at, expiresAt: at + hours * 3600_000,
          }
          set({
            tokens: [
              token,
              ...s.tokens.map((t) => (t.packageId === pkgId && tokenStatus(t) === 'ativo' ? { ...t, revokedAt: at, revokedReason: 'substituido' as const } : t)),
            ],
            log: [logEvent(`Gerou token de uso único ${token.code} para ${token.recipientName} (validade ${hours} h)`, r.name, pkgId), ...s.log],
          })
          return ok(token)
        },

        revokeToken: (residentId, code) => {
          const s = get()
          const r = s.residents.find((x) => x.id === residentId)
          const t = s.tokens.find((x) => x.code === code)
          if (!r || !t || t.aptId !== r.aptId) return fail('Token não encontrado.')
          if (tokenStatus(t) !== 'ativo') return fail('Este token não está mais ativo.')
          set({
            tokens: s.tokens.map((x) => (x.code === code ? { ...x, revokedAt: Date.now(), revokedReason: 'manual' } : x)),
            log: [logEvent(`Cancelou o token ${code}`, r.name, t.packageId), ...s.log],
          })
          return ok(undefined)
        },

        /* ---------------- Morador: segurança ---------------- */

        emergencyBlock: (residentId) => {
          const s = get()
          const r = s.residents.find((x) => x.id === residentId)
          if (!r) return fail('Morador não encontrado.')
          if (r.blocked) return fail('O bloqueio já está ativo.')
          const at = Date.now()
          // Titular: suspende todos os tokens da unidade. Dependente: só os próprios.
          const affects = (t: Token) => (r.role === 'titular' ? t.aptId === r.aptId : t.createdBy === r.id)
          const revokedTokens = s.tokens.filter((t) => affects(t) && tokenStatus(t) === 'ativo').length
          set({
            residents: s.residents.map((x) => (x.id === residentId ? { ...x, blocked: true, blockedAt: at } : x)),
            revokedQrs: { ...s.revokedQrs, [r.qrCode]: { residentId, reason: 'bloqueio' } },
            tokens: s.tokens.map((t) => (affects(t) && tokenStatus(t) === 'ativo' ? { ...t, revokedAt: at, revokedReason: 'bloqueio' } : t)),
            notices: [{ id: uid('n'), residentId, kind: 'seguranca', title: 'Bloqueio emergencial ativado',
              body: `QR Code do aparelho "${r.device}" e ${revokedTokens} token(s) foram revogados.`, channels: r.channels.filter((c) => c !== 'app'), at, read: false }, ...s.notices],
            log: [logEvent(`Acionou bloqueio emergencial (${r.device}). QR Code e ${revokedTokens} token(s) revogados`, r.name), ...s.log],
          })
          pushAlert('bloqueio', `Bloqueio emergencial: ${r.name}`,
            `Apto ${r.aptId}. O celular "${r.device}" foi reportado como perdido ou roubado. Recuse o QR Code antigo.`)
          return ok(undefined)
        },

        registerNewDevice: (residentId, device) => {
          const s = get()
          const r = s.residents.find((x) => x.id === residentId)
          if (!r) return fail('Morador não encontrado.')
          if (!device.trim()) return fail('Informe o nome do novo aparelho.')
          const qrCode = `VS${r.aptId}-${randomCode(4)}`
          set({
            residents: s.residents.map((x) => (x.id === residentId ? { ...x, blocked: false, blockedAt: undefined, qrCode, device: device.trim() } : x)),
            log: [logEvent(`Liberou novo aparelho (${device.trim()}) e recebeu novo QR Code`, r.name), ...s.log],
          })
          return ok(qrCode)
        },

        openSupportTicket: (residentId, text) => {
          const s = get()
          const r = s.residents.find((x) => x.id === residentId)
          if (!r) return fail('Morador não encontrado.')
          if (!text.trim()) return fail('Descreva o que aconteceu.')
          pushAlert('suporte', `Chamado de ${r.name} (Apto ${r.aptId})`, text.trim())
          set({ log: [logEvent('Abriu chamado de suporte para a administração', r.name), ...get().log] })
          return ok(undefined)
        },

        markNoticesRead: (residentId) =>
          set((s) => ({ notices: s.notices.map((n) => (n.residentId === residentId && !n.read ? { ...n, read: true } : n)) })),
        markAlertsSeen: () => set((s) => ({ alerts: s.alerts.map((a) => ({ ...a, seen: true })) })),
        dismissAlert: (id) => set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) })),
      }
    },
    {
      name: 'vila-serena-v3',
      partialize: (s) => {
        const { netOnline: _n, ...rest } = s
        return rest
      },
    },
  ),
)

export function useCurrentResident() {
  return useStore((s) => (s.session?.kind === 'morador' ? s.residents.find((r) => r.id === (s.session as { residentId: string }).residentId) : undefined))
}
