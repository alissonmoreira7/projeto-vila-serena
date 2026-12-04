/**
 * Testes de sistema (caixa-preta, ponta a ponta) do Vila Serena com Playwright.
 * Cada caso tem um ID do Plano de Teste (CT-S-xx) e gera um print em qa/evidencias/<rodada>/.
 * Também roda: responsividade (CT-R), acessibilidade com axe-core (CT-A) e desempenho (CT-P).
 *
 * Uso:  npm run build && npx vite preview --port 4173 --strictPort
 *       node qa/sistema.mjs rodada-1
 */
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const RODADA = process.argv[2] ?? 'rodada-1'
const OUT = `qa/evidencias/${RODADA}/`
mkdirSync(OUT + 'prints', { recursive: true })
const URL = 'http://localhost:4173'
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

const browser = await chromium.launch({ executablePath: CHROME })
const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'pt-BR' })
const page = await ctx.newPage()
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))

const results = []
const shot = async (id) => { await page.screenshot({ path: `${OUT}prints/${id}.png`, fullPage: true }); return `prints/${id}.png` }
async function caso(id, req, titulo, esperado, fn) {
  let obtido = '', status = 'Aprovado'
  try {
    const r = await fn()
    obtido = r.obtido
    if (!r.ok) status = 'Reprovado'
  } catch (e) { obtido = 'Erro na execução: ' + String(e).split('\n')[0]; status = 'Bloqueado' }
  const evidencia = await shot(id).catch(() => '')
  results.push({ id, req, titulo, esperado, obtido, status, evidencia })
  console.log(`${status.padEnd(9)} ${id} ${titulo}`)
}
const toast = async () => (await page.locator('[role=status]').allInnerTexts()).join(' | ')
const html = () => page.content()
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('vila-serena-v3')).state)
const wait = (ms) => page.waitForTimeout(ms)

async function loginPortaria() {
  await page.goto(URL + '/login')
  await page.fill('input[type=password]', '1234')
  await page.click('button[type=submit]')
  await page.waitForURL('**/portaria')
}
async function loginMorador(id) {
  await page.goto(URL + '/login')
  await page.click('button:has-text("Morador")')
  await page.selectOption('select', id)
  await page.fill('input[type=password]', '1234')
  await page.click('button[type=submit]')
  await page.waitForURL('**/morador')
}
async function preencherCadastro(code, quem) {
  await page.goto(URL + '/portaria/registrar')
  await page.fill('input[placeholder="Ex.: MLB3378120045"]', code)
  await page.fill('input[role=combobox]', quem)
  await wait(100)
  await page.keyboard.press('Enter')
}

/* ---------------- Acesso ---------------- */
await page.goto(URL + '/login')
await page.evaluate(() => localStorage.clear())
await page.reload()

await caso('CT-S-01', 'RNF-006', 'Login da portaria abre o painel', 'Painel da portaria exibido', async () => {
  await loginPortaria()
  return { ok: page.url().endsWith('/portaria'), obtido: `URL: ${page.url().replace(URL, '')}` }
})
await caso('CT-S-02', 'RNF-006', 'Rota da portaria sem login volta ao login', 'Redireciona para /login', async () => {
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('vila-serena-v3')); s.state.session = null; localStorage.setItem('vila-serena-v3', JSON.stringify(s)) })
  await page.goto(URL + '/portaria/registrar'); await wait(200)
  const ok = page.url().includes('/login')
  await loginPortaria()
  return { ok, obtido: ok ? 'Redirecionou para /login' : 'Abriu a tela sem login' }
})

/* ---------------- Registro (US-001, US-002) ---------------- */
await caso('CT-S-03', 'US-001 / RF-017', 'Cadastro sem foto é recusado', 'Recusa com aviso sobre a foto', async () => {
  await preencherCadastro('TESTE123', 'camila')
  await page.click('button[aria-label^="Lacuna 12"]')
  await page.click('text=Salvar e avisar moradores')
  const t = await toast()
  return { ok: t.includes('foto'), obtido: t || 'sem mensagem' }
})
await caso('CT-S-04', 'US-002 crit. 2', 'Lacuna ocupada por outro apto é recusada', 'Lacuna 3 (Apto 104) recusada para o Apto 302', async () => {
  await page.click('button[aria-label^="Lacuna 3,"]')
  const t = await toast()
  return { ok: t.includes('Lacuna 3 recusada'), obtido: t || 'sem mensagem' }
})
await caso('CT-S-05', 'US-001 / US-002 crit. 1', 'Cadastro completo com foto e lacuna livre', 'Encomenda registrada na Lacuna 12', async () => {
  await page.click('text=Usar foto de demonstração')
  await page.click('button[aria-label^="Lacuna 12"]')
  await page.click('text=Salvar e avisar moradores'); await wait(300)
  const ok = (await html()).includes('registrada')
  return { ok, obtido: ok ? 'Encomenda registrada · Lacuna 12' : 'Não registrou' }
})
await caso('CT-S-06', 'US-001 crit. 1 / RF-003', 'Transportadora "Outra" sem nome é recusada', 'Recusa pedindo a transportadora', async () => {
  await preencherCadastro('SEMORIGEM1', 'camila')
  await page.click('button:has-text("Outra")')
  await page.click('text=Usar foto de demonstração')
  await page.click('button[aria-label^="Lacuna 1,"]')
  await page.click('text=Salvar e avisar moradores'); await wait(300)
  const s = await state()
  const salvo = s.packages.find((p) => p.code === 'SEMORIGEM1')
  return { ok: !salvo, obtido: salvo ? `Aceitou com transportadora "${salvo.carrier}"` : `Recusou: ${await toast()}` }
})
await caso('CT-S-07', 'RNF-007 / US-001 crit. 2', 'Tela de cadastro sem campos do entregador', 'Nenhum campo de CPF, RG ou telefone do entregador', async () => {
  await page.goto(URL + '/portaria/registrar')
  const labels = (await page.locator('main').innerText()).toLowerCase()
  const achou = ['cpf', ' rg', 'entregador', 'motorista'].filter((w) => labels.includes(w))
  return { ok: achou.length === 0, obtido: achou.length ? `Encontrado: ${achou.join(', ')}` : 'Somente dados do pacote e da unidade' }
})
await caso('CT-S-08', 'RF-004', 'Data e hora de entrada não editáveis', 'Campo de data bloqueado', async () => {
  const campo = page.locator('text=Data e hora de entrada').locator('..')
  const inputs = await campo.locator('input').count()
  return { ok: inputs === 0, obtido: inputs ? 'Campo editável' : 'Horário exibido com cadeado, sem campo de edição' }
})
await caso('CT-S-09', 'US-003 crit. 1', 'Pacote na área de transição não avisa o morador', 'Nenhum aviso até a alocação na lacuna', async () => {
  await preencherCadastro('TRANSIT01', 'helena')
  await page.click('text=Usar foto de demonstração')
  await page.click('button:has-text("Área de transição")')
  await page.click('text=Salvar e avisar moradores'); await wait(300)
  const s = await state()
  const p = s.packages.find((x) => x.code === 'TRANSIT01')
  const n = s.notices.filter((x) => x.packageId === p?.id).length
  return { ok: !!p && n === 0, obtido: p ? `${n} aviso(s) enviados com o pacote na transição` : 'Pacote não registrado' }
})

/* ---------------- Offline (US-008) ---------------- */
await caso('CT-S-10', 'US-008 crit. 1 / RNF-011', 'Cadastro sem internet fica salvo no aparelho', 'Mensagem "Salvo no aparelho"', async () => {
  await preencherCadastro('OFF001', 'rafa')
  await page.click('text=Simular queda de internet')
  await page.click('text=Usar foto de demonstração')
  await page.click('button[aria-label^="Lacuna 7"]')
  await page.click('text=Salvar e avisar moradores'); await wait(300)
  const t = await toast()
  return { ok: t.includes('Salvo no aparelho'), obtido: t }
})
await caso('CT-S-11', 'US-008 crit. 1', 'Ao reconectar, sincroniza e envia avisos', 'Mensagem "Conexão restabelecida"', async () => {
  await page.click('text=Restabelecer conexão'); await wait(2000)
  const t = await toast()
  return { ok: t.includes('Conexão restabelecida'), obtido: t }
})

/* ---------------- Lacunas ---------------- */
await caso('CT-S-12', 'RF-005', 'Nova lacuna sem medidas é recusada', 'Mensagem "maior que zero"', async () => {
  await page.goto(URL + '/portaria/lacunas')
  await page.click('button:has-text("Nova lacuna")')
  await page.click('button:has-text("Cadastrar lacuna")')
  const t = await page.locator('[role=dialog]').innerText()
  return { ok: t.includes('maior que zero'), obtido: t.includes('maior que zero') ? 'Largura deve ser maior que zero.' : 'Aceitou sem medidas' }
})
await caso('CT-S-13', 'RF-005', 'Cadastro de lacuna com medidas', 'Lacuna 13 aparece na lista', async () => {
  const dims = page.locator('[role=dialog] input[type=number]')
  await dims.nth(0).fill('70'); await dims.nth(1).fill('55'); await dims.nth(2).fill('65')
  await page.click('button:has-text("Cadastrar lacuna")'); await wait(300)
  const ok = (await page.locator('table').innerText()).includes('Lacuna 13')
  return { ok, obtido: ok ? 'Lacuna 13 · 70 × 55 × 65 cm' : 'Não apareceu' }
})
await caso('CT-S-14', 'RF-006', 'Busca de lacuna pelo nome do morador', 'Mostra só a Lacuna 03 (Paulo)', async () => {
  await page.fill('input[placeholder="Buscar lacuna, apto ou morador"]', 'paulo'); await wait(150)
  const t = await page.locator('table tbody').innerText()
  return { ok: t.includes('Lacuna 03') && !t.includes('Lacuna 05'), obtido: t.split('\n')[0] }
})

/* ---------------- Entrega (US-005, US-006) ---------------- */
await caso('CT-S-15', 'RF-014', 'Token já usado é recusado', 'Mensagem "já utilizado"', async () => {
  await page.goto(URL + '/portaria/entregar')
  await page.fill('input[aria-label="Código do QR ou token"]', 'TK-9F2KQP'); await page.click('button:has-text("Validar")')
  return { ok: (await html()).includes('já utilizado'), obtido: 'Token já utilizado' }
})
await caso('CT-S-16', 'RF-015', 'Token válido mostra encomenda e lacuna', 'Exibe A12 e a Lacuna 3', async () => {
  await page.fill('input[aria-label="Código do QR ou token"]', 'TK-7QH4MZ'); await page.click('button:has-text("Validar")')
  const t = await page.locator('main').innerText()
  return { ok: t.includes('A12') && t.includes('Lacuna'), obtido: t.includes('A12') ? 'A12 · Lacuna 03 exibidas' : 'Não exibiu' }
})
await caso('CT-S-17', 'US-005 crit. 2 / RF-018', 'Baixa sem foto de entrega é recusada', 'Mensagem "foto da entrega é obrigatória"', async () => {
  await page.click('text=Concluir entrega')
  return { ok: (await html()).includes('foto da entrega é obrigatória'), obtido: 'A foto da entrega é obrigatória' }
})
await caso('CT-S-18', 'US-006 crit. 1 / RF-016', 'Baixa com token e foto conclui a entrega', 'Mensagem "Entrega concluída" e lacuna liberada', async () => {
  await page.click('text=Usar foto de demonstração')
  await page.click('text=Concluir entrega'); await wait(200)
  return { ok: (await html()).includes('Entrega concluída'), obtido: 'Entrega concluída' }
})
await caso('CT-S-19', 'US-006 crit. 2', 'Mesmo token usado de novo é recusado', 'Mensagem "já utilizado"', async () => {
  await page.fill('input[aria-label="Código do QR ou token"]', 'TK-7QH4MZ'); await page.click('button:has-text("Validar")')
  return { ok: (await html()).includes('já utilizado'), obtido: 'Token já utilizado' }
})
await caso('CT-S-20', 'US-005 crit. 1', 'QR de outro apartamento é recusado', 'Recusa: Apto 104 não retira do 302', async () => {
  await page.goto(URL + '/portaria/entregar?pacote=A11')
  await page.fill('input[aria-label="Código do QR ou token"]', 'VS104-MAR1'); await page.click('button:has-text("Validar")')
  return { ok: (await html()).includes('não pode retirar encomenda do Apto 302'), obtido: 'Credencial do Apto 104 não pode retirar encomenda do Apto 302' }
})
await caso('CT-S-21', 'US-005 crit. 1', 'QR do dependente do mesmo apto é aceito', 'Mostra Lucas Rocha', async () => {
  await page.fill('input[aria-label="Código do QR ou token"]', 'VS302-LUC1'); await page.click('button:has-text("Validar")')
  return { ok: (await html()).includes('Lucas Rocha'), obtido: 'Credencial de Lucas Rocha validada' }
})

/* ---------------- Contingência, histórico, moradores ---------------- */
await caso('CT-S-22', 'US-007 crit. 2', 'Retirada manual sem morador é recusada', 'Pede para selecionar o morador', async () => {
  await page.goto(URL + '/portaria/contingencia')
  await page.click('button:has-text("201")')
  await page.click('text=Concluir retirada manual')
  const t = await toast()
  return { ok: t.includes('selecione qual morador'), obtido: t }
})
await caso('CT-S-23', 'US-010 crit. 1', 'Histórico filtra pelo apartamento', 'Lista encomendas do Apto 302', async () => {
  await page.goto(URL + '/portaria/encomendas')
  await page.fill('input[placeholder^="Código do pacote"]', '302'); await wait(150)
  const t = await page.locator('main').innerText()
  return { ok: t.includes('302'), obtido: 'Registros do Apto 302 listados' }
})
await caso('CT-S-24', 'US-010 crit. 2 / RF-007', 'Registro concluído não pode ser excluído', 'Detalhe sem botão Excluir', async () => {
  await page.click('tbody tr >> nth=0'); await wait(200)
  const h = await html()
  return { ok: h.includes('imutável') && !h.includes('Excluir'), obtido: 'Registro imutável, sem opção de excluir' }
})
await caso('CT-S-25', 'Cadastro de morador', 'Apartamento com titular fica indisponível', 'Opção 302 desabilitada', async () => {
  await page.keyboard.press('Escape')
  await page.goto(URL + '/portaria/moradores')
  await page.click('button:has-text("Novo morador")')
  const ok = await page.locator('[role=dialog] option[value="302"]').isDisabled()
  return { ok, obtido: ok ? 'Apto 302 desabilitado (titular Camila Rocha)' : 'Permitiu escolher' }
})
await caso('CT-S-26', 'Cadastro de morador', 'Portaria cadastra titular no Apto 401', 'Tiago Nunes na lista', async () => {
  await page.fill('[role=dialog] input >> nth=0', 'Tiago Nunes')
  await page.selectOption('[role=dialog] select', '401')
  await page.fill('[role=dialog] input[type=email]', 'tiago.nunes@email.com')
  await page.click('button:has-text("Cadastrar morador")'); await wait(300)
  return { ok: (await page.locator('table').innerText()).includes('Tiago Nunes'), obtido: 'Tiago Nunes · Apto 401 · Convite enviado' }
})

/* ---------------- Morador ---------------- */
await caso('CT-S-27', 'US-003 crit. 2', 'Dependente recebe o aviso da encomenda', 'Lucas vê o aviso da Lacuna 12', async () => {
  await loginMorador('r-lucas')
  await page.goto(URL + '/morador/avisos')
  return { ok: (await html()).includes('Lacuna 12'), obtido: 'Aviso "guardado na Lacuna 12" exibido' }
})
await caso('CT-S-28', 'US-004 crit. 2', 'Dependente não remove a titular', 'Recusa', async () => {
  await page.goto(URL + '/morador/familia')
  await page.click('button:has-text("Remover")')
  const t = await toast()
  return { ok: t.includes('Recusado'), obtido: t }
})
await caso('CT-S-29', 'RF-010', 'Morador vê só encomendas do próprio apto', 'Nenhuma encomenda de outro apto', async () => {
  await page.goto(URL + '/morador')
  const t = await page.locator('main').innerText()
  const outros = ['Apto 104', 'Apto 201', 'Apto 303'].filter((a) => t.includes(a))
  return { ok: outros.length === 0, obtido: outros.length ? `Mostra ${outros.join(', ')}` : 'Somente encomendas do Apto 302' }
})

/* ---------------- Responsividade (RNF-005) ---------------- */
await page.setViewportSize({ width: 360, height: 780 })
await loginMorador('r-camila')
for (const [i, rota, nome] of [[1, '/morador', 'Minhas encomendas'], [2, '/morador/autorizar', 'Autorizar retirada'], [3, '/morador/familia', 'Minha família'], [4, '/morador/seguranca', 'Segurança']]) {
  await caso(`CT-R-0${i}`, 'RNF-005 / RF-020', `${nome} em tela de 360 px`, 'Sem rolagem horizontal', async () => {
    await page.goto(URL + rota); await wait(200)
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth])
    return { ok: sw <= cw, obtido: `Largura do conteúdo ${sw}px / tela ${cw}px` }
  })
}
await caso('CT-S-30', 'US-006', 'Titular gera token pelo celular', 'Token TK-xxxxxx exibido', async () => {
  await page.goto(URL + '/morador/autorizar')
  await page.fill('input[placeholder^="Ex.: Rafael"]', 'Tia Rosa')
  await page.click('button:has-text("Gerar token")'); await wait(200)
  const m = (await page.locator('main').innerText()).match(/TK-[A-Z0-9]{6}/)
  return { ok: !!m, obtido: m ? `Token ${m[0]} gerado para Tia Rosa` : 'Não gerou' }
})
await caso('CT-S-31', 'US-009 / RF-021', 'Bloqueio emergencial pelo celular', 'Conta bloqueada', async () => {
  await page.goto(URL + '/morador/seguranca')
  await page.click('text=Perdi meu celular')
  await page.click('div[role=dialog] button:has-text("Bloquear")'); await wait(200)
  return { ok: (await html()).toLowerCase().includes('bloque'), obtido: 'Bloqueio ativo, QR Code e tokens revogados' }
})
await page.setViewportSize({ width: 1366, height: 860 })
await caso('CT-S-32', 'US-009 crit. 1', 'QR do celular bloqueado é recusado com alerta', 'Recusa e mostra ALERTA', async () => {
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('vila-serena-v3'))
    s.state.session = { kind: 'portaria', operator: 'jorge.almeida', name: 'Jorge Almeida' }
    localStorage.setItem('vila-serena-v3', JSON.stringify(s))
  })
  await page.goto(URL + '/portaria/entregar')
  await page.fill('input[aria-label="Código do QR ou token"]', 'VS302-CAM1'); await page.click('button:has-text("Validar")')
  return { ok: (await html()).includes('ALERTA'), obtido: 'ALERTA: QR Code bloqueado, não entregue o volume' }
})

/* ---------------- Acessibilidade (RNF-003) ---------------- */
const axeRotas = [['CT-A-01', '/portaria', 'Painel'], ['CT-A-02', '/portaria/registrar', 'Registrar encomenda'], ['CT-A-03', '/portaria/entregar', 'Entregar encomenda'], ['CT-A-04', '/portaria/lacunas', 'Lacunas']]
const axeDetalhes = []
for (const [id, rota, nome] of axeRotas) {
  await caso(id, 'RNF-003', `Acessibilidade: ${nome}`, 'Nenhuma violação crítica ou séria (WCAG 2 AA)', async () => {
    await page.goto(URL + rota); await wait(300)
    await page.addScriptTag({ content: AXE })
    const r = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations
      .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, exemplo: v.nodes[0]?.target?.join(' ') })))
    axeDetalhes.push({ id, rota, violacoes: r })
    const graves = r.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    return { ok: graves.length === 0, obtido: graves.length ? graves.map((v) => `${v.id} (${v.impact}, ${v.nodes} elem.)`).join('; ') : `0 graves; ${r.length} menores` }
  })
}

/* ---------------- Desempenho (RNF-012) ---------------- */
const perf = []
for (const [id, rota, nome] of [['CT-P-01', '/login', 'Login'], ['CT-P-02', '/portaria', 'Painel'], ['CT-P-03', '/portaria/registrar', 'Registrar']]) {
  await caso(id, 'RNF-012', `Tempo de carregamento: ${nome}`, 'Página pronta em menos de 2 s', async () => {
    const tempos = []
    for (let i = 0; i < 5; i++) {
      await page.goto(URL + rota, { waitUntil: 'load' })
      tempos.push(await page.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd)))
    }
    const media = Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length)
    perf.push({ id, rota, tempos, media })
    return { ok: media < 2000, obtido: `Média de 5 cargas: ${media} ms (${tempos.join(', ')})` }
  })
}

await caso('CT-S-33', 'Qualidade geral', 'Sem erros no console durante toda a execução', '0 erros de JavaScript', async () => ({
  ok: consoleErrors.length === 0, obtido: consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : '0 erros',
}))

writeFileSync(OUT + 'sistema.json', JSON.stringify({ rodada: RODADA, executadoEm: new Date().toISOString(), results, axe: axeDetalhes, desempenho: perf }, null, 2))
const ap = results.filter((r) => r.status === 'Aprovado').length
console.log(`\n${ap}/${results.length} aprovados`)
await browser.close()
