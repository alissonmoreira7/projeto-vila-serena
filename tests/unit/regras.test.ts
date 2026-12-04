/**
 * Testes de unidade (caixa-branca) das regras de negócio do Vila Serena.
 * Cada `it` tem o ID do caso de teste do Plano de Teste (CT-U-xx) e o requisito que cobre.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { slotOccupant, tokenStatus, useStore } from '../../src/lib/store'

const S = () => useStore.getState()
const FOTO = 'data:image/png;base64,iVBORw0KGgo='
const H = 3600_000

beforeEach(() => {
  S().resetDemo()
  S().setNetOnline(true)
  S().login({ kind: 'portaria', operator: 'Seu Jorge', name: 'Portaria' })
})

const novo = (over: Partial<Parameters<ReturnType<typeof S>['registerPackage']>[0]> = {}) =>
  S().registerPackage({ code: 'TESTE001', carrier: 'Mercado Livre', aptId: '302', slotId: 12, photoIn: FOTO, ...over })

const avisosDe = (residentId: string) => S().notices.filter((n) => n.residentId === residentId)

describe('Registro de encomenda (RF-001 a RF-004, US-001)', () => {
  it('CT-U-01 RF-001: aceita cadastro completo e gera ID interno', () => {
    const r = novo()
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.data.id).toMatch(/^A\d+/)
  })
  it('CT-U-02 RF-001: recusa código vazio ou só com espaços', () => {
    expect(novo({ code: '' }).ok).toBe(false)
    expect(novo({ code: '    ' }).ok).toBe(false)
  })
  it('CT-U-03 RF-002: recusa apartamento inexistente', () => {
    expect(novo({ aptId: '999' }).ok).toBe(false)
  })
  it('CT-U-04 RF-002: recusa destinatário de outro apartamento', () => {
    expect(novo({ recipientId: 'r-marta' }).ok).toBe(false)
  })
  it('CT-U-05 RF-017/US-001: recusa cadastro sem foto do volume', () => {
    expect(novo({ photoIn: '' }).ok).toBe(false)
  })
  it('CT-U-06 US-001 crit. 1: exige transportadora/origem', () => {
    expect(novo({ carrier: '' }).ok).toBe(false)
  })
  it('CT-U-07 RF-004: grava data e hora do recebimento automaticamente', () => {
    const antes = Date.now()
    const r = novo()
    expect(r.ok && r.data.receivedAt >= antes && r.data.receivedAt <= Date.now()).toBe(true)
  })
  it('CT-U-08 RNF-007: encomenda não guarda dados do entregador', () => {
    const r = novo()
    const campos = r.ok ? Object.keys(r.data).join(' ').toLowerCase() : ''
    expect(campos).not.toMatch(/cpf|rg|entregador|motorista|driver/)
  })
  it('CT-U-09 RF-001: recusa código duplicado ainda aguardando retirada', () => {
    novo()
    expect(novo({ slotId: 1 }).ok).toBe(false)
  })
})

describe('Lacunas (RF-005, US-002)', () => {
  it('CT-U-10 US-002 crit. 1: aloca em lacuna livre e marca como ocupada', () => {
    expect(slotOccupant(S().packages, 12)).toBeNull()
    novo()
    expect(slotOccupant(S().packages, 12)).toBe('302')
  })
  it('CT-U-11 US-002 crit. 2: recusa lacuna ocupada por outro apartamento', () => {
    expect(novo({ aptId: '104', slotId: 5 }).ok).toBe(false) // Lacuna 5 = Apto 302
  })
  it('CT-U-12 US-002: aceita lacuna já ocupada pelo mesmo apartamento', () => {
    expect(novo({ slotId: 5 }).ok).toBe(true)
  })
  it.each([
    [0, false], [1, true], [300, true], [301, false], [-5, false],
  ])('CT-U-13 valor-limite: medida %s cm → aceita = %s', (v, esperado) => {
    expect(S().addSlot({ name: `Teste ${v}`, width: v, height: 40, depth: 40 }).ok).toBe(esperado)
  })
  it('CT-U-14: recusa lacuna com nome repetido', () => {
    expect(S().addSlot({ name: 'lacuna 01', width: 40, height: 40, depth: 40 }).ok).toBe(false)
  })
})

describe('Notificações (RF-008, RF-009, US-003)', () => {
  it('CT-U-15 US-003 crit. 2: avisa todos os moradores ativos do apartamento', () => {
    novo()
    expect(avisosDe('r-camila').some((n) => n.title.includes('Mercado Livre'))).toBe(true)
    expect(avisosDe('r-lucas').some((n) => n.title.includes('Mercado Livre'))).toBe(true)
    expect(avisosDe('r-marta').some((n) => n.title.includes('Mercado Livre'))).toBe(false)
  })
  it('CT-U-16 US-003 crit. 1: não avisa antes de definir a lacuna física', () => {
    const r = novo({ slotId: null }) // área de transição
    expect(r.ok).toBe(true)
    expect(S().notices.filter((n) => r.ok && n.packageId === r.data.id)).toHaveLength(0)
  })
  it('CT-U-17 US-003: avisa ao mover da área de transição para uma lacuna', () => {
    const r = novo({ slotId: null })
    if (!r.ok) throw new Error(r.error)
    S().moveToSlot(r.data.id, 12)
    expect(S().notices.filter((n) => n.packageId === r.data.id && n.residentId === 'r-camila')).toHaveLength(1)
  })
  it('CT-U-18 RF-009: aviso leva os canais configurados pelo morador', () => {
    novo()
    const n = avisosDe('r-camila').find((x) => x.title.includes('Mercado Livre'))
    expect(n?.channels).toEqual(['app', 'whatsapp', 'email'])
  })
})

describe('Família (RF-011, US-004)', () => {
  it('CT-U-19 US-004 crit. 1: titular cadastra dependente na própria unidade', () => {
    const r = S().addDependent('r-camila', { name: 'Pedro Rocha', phone: '', email: '' })
    expect(r.ok && r.data.aptId === '302' && r.data.role === 'dependente').toBe(true)
  })
  it('CT-U-20 US-004 crit. 2: dependente não remove o titular', () => {
    expect(S().removeResident('r-lucas', 'r-camila').ok).toBe(false)
  })
  it('CT-U-21: titular não gerencia morador de outra unidade', () => {
    expect(S().removeResident('r-camila', 'r-paulo').ok).toBe(false)
  })
  it('CT-U-22: desvincular dependente invalida o QR Code dele', () => {
    S().removeResident('r-camila', 'r-lucas')
    expect(S().validateCredential('VS302-LUC1').ok).toBe(false)
  })
})

describe('Retirada (RF-012 a RF-018, US-005, US-006)', () => {
  it('CT-U-23 US-005 crit. 1: QR do próprio apto é aceito', () => {
    expect(S().validateCredential('VS302-LUC1').ok).toBe(true)
  })
  it('CT-U-24 US-005 crit. 1: QR de outro apto é recusado', () => {
    expect(S().validateCredential('VS104-MAR1', 'A11').ok).toBe(false)
  })
  it('CT-U-25 US-005 crit. 2: recusa baixa sem foto de entrega', () => {
    expect(S().deliver({ pkgIds: ['A11'], method: 'qr', residentId: 'r-camila', photoOut: '' }).ok).toBe(false)
  })
  it('CT-U-26 RF-016: baixa muda status, grava saída e libera a lacuna', () => {
    S().deliver({ pkgIds: ['A10', 'A11', 'A08'].filter((id) => S().packages.find((p) => p.id === id)?.status === 'aguardando'),
      method: 'qr', residentId: 'r-camila', photoOut: FOTO })
    const p = S().packages.find((x) => x.id === 'A11')!
    expect(p.status).toBe('entregue')
    expect(p.deliveredAt).toBeTypeOf('number')
    expect(slotOccupant(S().packages, 5)).toBeNull()
  })
  it('CT-U-27 US-006 crit. 1: token válido dentro do prazo é aceito', () => {
    expect(S().validateCredential('tk-7qh4mz').ok).toBe(true)
  })
  it('CT-U-28 RF-014: token já usado é recusado', () => {
    expect(S().validateCredential('TK-9F2KQP').ok).toBe(false)
  })
  it('CT-U-29 US-006 crit. 2: token expirado é recusado', () => {
    const r = S().generateToken('r-camila', 'A11', 'Vizinha', 1)
    if (!r.ok) throw new Error(r.error)
    expect(tokenStatus(r.data, Date.now() + 2 * H)).toBe('expirado')
  })
  it.each([[0], [-1]])('CT-U-30 valor-limite: token com validade de %s h é recusado', (h) => {
    expect(S().generateToken('r-camila', 'A11', 'Vizinha', h).ok).toBe(false)
  })
  it('CT-U-31 RF-013: token só baixa a encomenda para a qual foi gerado', () => {
    // TK-7QH4MZ foi gerado para A12; tentar usá-lo para dar baixa em A14 (mesmo apto)
    const r = S().deliver({ pkgIds: ['A14'], method: 'token', tokenCode: 'TK-7QH4MZ', photoOut: FOTO })
    expect(r.ok).toBe(false)
  })
  it('CT-U-32 RF-014: token não pode ser usado duas vezes na baixa', () => {
    expect(S().deliver({ pkgIds: ['A12'], method: 'token', tokenCode: 'TK-7QH4MZ', photoOut: FOTO }).ok).toBe(true)
    expect(S().validateCredential('TK-7QH4MZ').ok).toBe(false)
  })
  it('CT-U-33 RF-013: dependente não gera token para terceiros', () => {
    expect(S().generateToken('r-lucas', 'A11', 'Amigo', 2).ok).toBe(false)
  })
})

describe('Contingência (US-007)', () => {
  it('CT-U-34 US-007 crit. 2: recusa baixa manual sem morador', () => {
    expect(S().deliver({ pkgIds: ['A12'], method: 'manual', photoOut: FOTO }).ok).toBe(false)
  })
  it('CT-U-35 US-007 crit. 1: baixa manual registra o operador', () => {
    S().deliver({ pkgIds: ['A12'], method: 'manual', residentId: 'r-marta', photoOut: FOTO })
    expect(S().packages.find((p) => p.id === 'A12')?.deliveredBy).toBe('Seu Jorge')
  })
})

describe('Offline (RNF-011, US-008)', () => {
  it('CT-U-36 US-008 crit. 1: cadastra sem conexão e guarda o aviso na fila', () => {
    S().setNetOnline(false)
    const r = novo()
    expect(r.ok && r.data.synced === false).toBe(true)
    expect(S().queuedNotices.length).toBeGreaterThan(0)
  })
  it('CT-U-37 US-008: ao reconectar sincroniza e envia os avisos', () => {
    S().setNetOnline(false)
    novo()
    S().setNetOnline(true)
    expect(S().syncPending()).toBe(1)
    expect(S().queuedNotices).toHaveLength(0)
    expect(S().packages.every((p) => p.synced)).toBe(true)
  })
})

describe('Bloqueio emergencial (RF-021, US-009)', () => {
  it('CT-U-38 US-009 crit. 1: QR do celular bloqueado é recusado com alerta', () => {
    S().emergencyBlock('r-camila')
    const r = S().validateCredential('VS302-CAM1')
    expect(r.ok).toBe(false)
    expect(!r.ok && r.blocked).toBe(true)
    expect(S().alerts.some((a) => a.kind === 'tentativa')).toBe(true)
  })
  it('CT-U-39 US-009 crit. 2: bloqueio revoga os tokens ativos da unidade', () => {
    S().emergencyBlock('r-marta')
    expect(S().validateCredential('TK-7QH4MZ').ok).toBe(false)
  })
  it('CT-U-40: conta bloqueada não gera token', () => {
    S().emergencyBlock('r-camila')
    expect(S().generateToken('r-camila', 'A11', 'X', 2).ok).toBe(false)
  })
})

describe('Cadastro de titular pela portaria', () => {
  const dados = { name: 'Tiago Nunes', aptId: '401', phone: '(71) 98888-7777', email: 'tiago@email.com' }
  it('CT-U-41: portaria cadastra titular em apto sem titular', () => {
    expect(S().registerTitular(dados).ok).toBe(true)
  })
  it('CT-U-42: recusa segundo titular no mesmo apto', () => {
    expect(S().registerTitular({ ...dados, aptId: '302' }).ok).toBe(false)
  })
  it.each([['tiago@'], ['tiago.com'], ['']])('CT-U-43 e-mail inválido "%s" é recusado', (email) => {
    expect(S().registerTitular({ ...dados, email }).ok).toBe(false)
  })
  it('CT-U-44 valor-limite: celular com 9 dígitos é recusado, com 10 é aceito', () => {
    expect(S().registerTitular({ ...dados, phone: '719888877' }).ok).toBe(false)
    expect(S().registerTitular({ ...dados, phone: '7198888777' }).ok).toBe(true)
  })
  it('CT-U-45 RNF-006: morador não cadastra titular', () => {
    S().login({ kind: 'morador', residentId: 'r-camila' })
    expect(S().registerTitular(dados).ok).toBe(false)
  })
})
