export type Channel = 'app' | 'whatsapp' | 'sms' | 'email'
export type ResidentRole = 'titular' | 'dependente'

export interface Apartment {
  id: string
  floor: number
}

export interface Resident {
  id: string
  name: string
  aptId: string
  role: ResidentRole
  phone: string
  email: string
  channels: Channel[]
  /** Credencial pessoal mostrada como QR Code na portaria */
  qrCode: string
  device: string
  active: boolean
  blocked: boolean
  blockedAt?: number
}

/** Escaninho físico da portaria. Dimensões internas em centímetros. */
export interface SlotMeta {
  id: number
  name: string
  width: number
  height: number
  depth: number
}

export type PackageStatus = 'aguardando' | 'entregue'
export type DeliveryMethod = 'qr' | 'token' | 'manual'

export interface Pkg {
  /** Identificador interno, ex.: A15 */
  id: string
  /** Código impresso na etiqueta */
  code: string
  carrier: string
  aptId: string
  /** Morador a quem a encomenda foi endereçada (nome informado pelo entregador) */
  recipientId?: string
  recipientName?: string
  /** null = área de transição (sem lacuna livre) */
  slotId: number | null
  receivedAt: number
  receivedBy: string
  photoIn: string
  status: PackageStatus
  deliveredAt?: number
  deliveredBy?: string
  deliveredTo?: string
  deliveredToResidentId?: string
  method?: DeliveryMethod
  tokenCode?: string
  photoOut?: string
  /** false enquanto foi registrado offline e ainda não subiu para a nuvem */
  synced: boolean
}

export type TokenRevokeReason = 'bloqueio' | 'manual' | 'substituido' | 'desvinculado'

export interface Token {
  code: string
  packageId: string
  aptId: string
  createdBy: string
  recipientName: string
  createdAt: number
  expiresAt: number
  usedAt?: number
  revokedAt?: number
  revokedReason?: TokenRevokeReason
}

export type TokenStatus = 'ativo' | 'usado' | 'expirado' | 'revogado'

export type NoticeKind = 'chegada' | 'retirada' | 'seguranca'

export interface Notice {
  id: string
  residentId: string
  packageId?: string
  kind: NoticeKind
  title: string
  body: string
  channels: Channel[]
  at: number
  read: boolean
}

export type AlertKind = 'bloqueio' | 'tentativa' | 'suporte'

export interface PortariaAlert {
  id: string
  kind: AlertKind
  title: string
  body: string
  at: number
  seen: boolean
}

export interface LogEvent {
  id: string
  at: number
  packageId?: string
  actor: string
  action: string
}

export interface RevokedQr {
  residentId: string
  reason: 'bloqueio' | 'desvinculado'
}

export type Session =
  | { kind: 'portaria'; operator: string; name: string }
  | { kind: 'morador'; residentId: string }
  | null

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string }
