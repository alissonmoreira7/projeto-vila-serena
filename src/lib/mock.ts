import type { Apartment, Channel, LogEvent, Notice, Pkg, Resident, SlotMeta, Token } from './types'
import { sampleKey } from './photo'

export const CARRIERS = ['Mercado Livre', 'Shopee', 'Amazon', 'Correios', 'Magalu', 'Jadlog', 'Loggi']
export const SLOT_COUNT = 12
export const PORTARIA_USERS = [
  { user: 'jorge.almeida', name: 'Jorge Almeida' },
  { user: 'portaria.noite', name: 'Turno da noite' },
]

const H = 3600_000
const D = 24 * H

let n = 0
const id = (p: string) => `${p}${(++n).toString(36)}${Math.random().toString(36).slice(2, 6)}`

function resident(
  rid: string,
  name: string,
  aptId: string,
  role: Resident['role'],
  qrCode: string,
  device: string,
  channels: Channel[] = ['app', 'whatsapp'],
): Resident {
  const slug = name.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').split(' ')
  return {
    id: rid,
    name,
    aptId,
    role,
    phone: `(71) 9${8000 + aptId.charCodeAt(0) * 7 + name.length}-${1000 + Number(aptId)}`,
    email: `${slug[0]}.${slug[slug.length - 1]}@email.com`,
    channels,
    qrCode,
    device,
    active: true,
    blocked: false,
  }
}

export function makeSeed() {
  const now = Date.now()

  const apartments: Apartment[] = ['101', '102', '103', '104', '201', '202', '203', '204', '301', '302', '303', '304', '401', '402', '403', '404'].map(
    (a) => ({ id: a, floor: Number(a[0]) }),
  )

  const residents: Resident[] = [
    resident('r-camila', 'Camila Rocha', '302', 'titular', 'VS302-CAM1', 'iPhone 14 de Camila', ['app', 'whatsapp', 'email']),
    resident('r-lucas', 'Lucas Rocha', '302', 'dependente', 'VS302-LUC1', 'Galaxy A54 de Lucas', ['app']),
    resident('r-marta', 'Marta Ferreira', '104', 'titular', 'VS104-MAR1', 'Moto G de Marta', ['app', 'sms']),
    resident('r-paulo', 'Paulo Ferreira', '104', 'dependente', 'VS104-PAU1', 'iPhone 12 de Paulo'),
    resident('r-rafael', 'Rafael Souza', '201', 'titular', 'VS201-RAF1', 'Pixel 8 de Rafael'),
    resident('r-ana', 'Ana Paula Reis', '101', 'titular', 'VS101-ANA1', 'iPhone 13 de Ana'),
    resident('r-bruno', 'Bruno Carvalho', '102', 'titular', 'VS102-BRU1', 'Galaxy S23 de Bruno'),
    resident('r-fernanda', 'Fernanda Dias', '103', 'titular', 'VS103-FER1', 'Moto Edge de Fernanda'),
    resident('r-juliana', 'Juliana Matos', '202', 'titular', 'VS202-JUL1', 'iPhone 15 de Juliana'),
    resident('r-beatriz', 'Beatriz Lima', '203', 'titular', 'VS203-BEA1', 'Galaxy A34 de Beatriz'),
    resident('r-diego', 'Diego Antunes', '204', 'titular', 'VS204-DIE1', 'Redmi Note de Diego'),
    resident('r-helena', 'Helena Prado', '301', 'titular', 'VS301-HEL1', 'iPhone 11 de Helena'),
    resident('r-igor', 'Igor Bastos', '303', 'titular', 'VS303-IGO1', 'Pixel 7 de Igor'),
    resident('r-sofia', 'Sofia Mendes', '304', 'titular', 'VS304-SOF1', 'Galaxy S22 de Sofia'),
  ]

  const pkg = (p: Partial<Pkg> & Pick<Pkg, 'id' | 'code' | 'carrier' | 'aptId' | 'slotId' | 'receivedAt'>): Pkg => ({
    receivedBy: 'jorge.almeida',
    photoIn: sampleKey(p.code, 'in'),
    status: 'aguardando',
    synced: true,
    ...p,
  })

  const packages: Pkg[] = [
    pkg({ id: 'A08', recipientId: 'r-camila', recipientName: 'Camila Rocha', code: 'BR482913374', carrier: 'Amazon', aptId: '302', slotId: 2, receivedAt: now - 3 * D - 4 * H,
      status: 'entregue', deliveredAt: now - 3 * D + 2 * H, deliveredBy: 'jorge.almeida', deliveredTo: 'Camila Rocha',
      deliveredToResidentId: 'r-camila', method: 'qr', photoOut: sampleKey('BR482913374', 'out') }),
    pkg({ id: 'A09', code: 'MGL0099213', carrier: 'Magalu', aptId: '203', slotId: 8, receivedAt: now - 2 * D - 6 * H,
      status: 'entregue', deliveredAt: now - 2 * D, deliveredBy: 'portaria.noite', deliveredTo: 'Carla (irmã), terceiro autorizado',
      method: 'token', tokenCode: 'TK-9F2KQP', photoOut: sampleKey('MGL0099213', 'out') }),
    pkg({ id: 'A10', recipientId: 'r-lucas', recipientName: 'Lucas Rocha', code: 'SPXBR0328841', carrier: 'Shopee', aptId: '302', slotId: 5, receivedAt: now - D - 5 * H,
      status: 'entregue', deliveredAt: now - D - 1 * H, deliveredBy: 'jorge.almeida', deliveredTo: 'Lucas Rocha',
      deliveredToResidentId: 'r-lucas', method: 'manual', photoOut: sampleKey('SPXBR0328841', 'out') }),
    pkg({ id: 'A11', recipientId: 'r-camila', recipientName: 'Camila Rocha', code: 'MLB3378120045', carrier: 'Mercado Livre', aptId: '302', slotId: 5, receivedAt: now - 2 * H }),
    pkg({ id: 'A12', recipientId: 'r-marta', recipientName: 'Marta Ferreira', code: 'QB771204958BR', carrier: 'Correios', aptId: '104', slotId: 3, receivedAt: now - 5 * H }),
    pkg({ id: 'A13', recipientId: 'r-rafael', recipientName: 'Rafael Souza', code: 'TBA30219887', carrier: 'Amazon', aptId: '201', slotId: 7, receivedAt: now - D - 2 * H }),
    pkg({ id: 'A14', recipientId: 'r-paulo', recipientName: 'Paulo Ferreira', code: 'SPXBR0419932', carrier: 'Shopee', aptId: '104', slotId: 3, receivedAt: now - 3 * H }),
    pkg({ id: 'A15', recipientId: 'r-igor', recipientName: 'Igor Bastos', code: 'JD00418823', carrier: 'Jadlog', aptId: '303', slotId: 10, receivedAt: now - 50 * 60_000 }),
  ]

  const tokens: Token[] = [
    { code: 'TK-9F2KQP', packageId: 'A09', aptId: '203', createdBy: 'r-beatriz', recipientName: 'Carla (irmã)',
      createdAt: now - 2 * D - 3 * H, expiresAt: now - D, usedAt: now - 2 * D },
    { code: 'TK-7QH4MZ', packageId: 'A12', aptId: '104', createdBy: 'r-marta', recipientName: 'Rafael (vizinho do 201)',
      createdAt: now - 30 * 60_000, expiresAt: now + 23 * H },
  ]

  const notices: Notice[] = []
  const log: LogEvent[] = []
  for (const p of packages) {
    log.push({ id: id('e'), at: p.receivedAt, packageId: p.id, actor: p.receivedBy,
      action: `Registrou ${p.id} (${p.carrier}) para o Apto ${p.aptId} com foto de entrada` })
    log.push({ id: id('e'), at: p.receivedAt + 30_000, packageId: p.id, actor: p.receivedBy,
      action: `Alocou ${p.id} na Lacuna ${p.slotId}` })
    log.push({ id: id('e'), at: p.receivedAt + 31_000, packageId: p.id, actor: 'sistema',
      action: `Avisou os moradores do Apto ${p.aptId}` })
    for (const r of residents.filter((r) => r.aptId === p.aptId)) {
      notices.push({ id: id('n'), residentId: r.id, packageId: p.id, kind: 'chegada',
        title: `Encomenda ${p.carrier} na portaria`,
        body: `O pacote ${p.id} já está guardado na Lacuna ${p.slotId}. Pode descer para retirar.`,
        channels: r.channels, at: p.receivedAt + 31_000, read: p.status === 'entregue' })
    }
    if (p.status === 'entregue' && p.deliveredAt) {
      log.push({ id: id('e'), at: p.deliveredAt, packageId: p.id, actor: p.deliveredBy!,
        action: `Entregou ${p.id} para ${p.deliveredTo} (${p.method === 'qr' ? 'QR Code' : p.method === 'token' ? 'token de uso único' : 'retirada manual'}) com foto de entrega. Lacuna ${p.slotId} liberada` })
      for (const r of residents.filter((r) => r.aptId === p.aptId)) {
        notices.push({ id: id('n'), residentId: r.id, packageId: p.id, kind: 'retirada',
          title: `Encomenda ${p.id} retirada`, body: `Retirada por ${p.deliveredTo} em ${new Date(p.deliveredAt).toLocaleString('pt-BR')}.`,
          channels: r.channels, at: p.deliveredAt, read: true })
      }
    }
  }
  log.push({ id: id('e'), at: now - 30 * 60_000, packageId: 'A12', actor: 'Marta Ferreira',
    action: 'Gerou token de uso único TK-7QH4MZ para Rafael (vizinho do 201)' })

  return {
    apartments,
    residents,
    slots: Array.from({ length: SLOT_COUNT }, (_, i) => i + 1),
    slotMeta: Object.fromEntries(Array.from({ length: SLOT_COUNT }, (_, i) => {
      const n = i + 1
      // Fileira de cima: pequenas; meio: médias; de baixo: grandes
      const [width, height, depth] = n <= 4 ? [40, 30, 40] : n <= 8 ? [50, 40, 50] : [60, 50, 60]
      return [n, { id: n, name: `Lacuna ${String(n).padStart(2, '0')}`, width, height, depth }]
    })) as Record<number, SlotMeta>,
    packages,
    tokens,
    notices,
    queuedNotices: [] as Notice[],
    alerts: [],
    log,
    revokedQrs: {},
    seq: 15,
  }
}
