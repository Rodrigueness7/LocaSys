const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const xlsx = require('xlsx')
const { start } = require('../support/system')

let system, admin
before(async () => {
    system = await start()
    admin = await system.login('admin')
})
after(() => system?.stop())

const period = { initPeriod: '2026-01-01', finishPeriod: '2026-01-31', idBranch: 1 }

const importSpreadsheet = async (values = [[100, 1234.56], [200, 10]], dates = period) => {
    const row = (codProd, value) => ({ 'Nº K&M': codProd, 'Proposta': 'P1', 'Descrição': 'Notebook', 'Início': '01/01/2026', 'Fim': '', 'Entrada': '', 'Saída': '', 'Valor': value })
    const book = xlsx.utils.book_new()
    xlsx.utils.book_append_sheet(book, xlsx.utils.json_to_sheet(values.map(([codProd, value]) => row(codProd, value))), 'Dados')

    const form = new FormData()
    form.append('file', new Blob([xlsx.write(book, { type: 'buffer', bookType: 'xlsx' })]), 'aluguel.xlsx')

    await system.request('POST', '/uploadFile', { token: admin, body: form })
    return system.request('POST', '/addEquipmentRental', { token: admin, body: { cell1: 'A1', cell2: `H${values.length + 1}`, ...dates } })
}

// Como a planilha da locadora: textos acima, colunas mescladas (com vazios no meio) e uma linha de total no fim
const rentalSpreadsheet = ({ branches = ['CENTRO', 'CENTRO'], above = [], below = [], header = 'Nº K&M' } = {}) => {
    const rows = [['LOCADORA'], ...above, [],
        ['', '', '', header, '', 'Proposta', 'Cliente', 'Descrição', 'Início', 'Fim', 'Entrada', 'Saída', 'Dias', '', 'Valor'],
        ...branches.map((branch, index) => ['', '', '', 100 + index, '', 'PL1', branch, 'MONITOR', '01/01/2026', '', '', '', 'Mensal', '', 21.99]),
        ['', '', '', '', '', '', '', 'TOTAL', '', '', '', '', '', '', 43.98], ...below]
    const book = xlsx.utils.book_new()
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(rows), 'Dados')
    const form = new FormData()
    form.append('file', new Blob([xlsx.write(book, { type: 'buffer', bookType: 'xlsx' })]), 'planilha.xlsx')
    return form
}
const inspect = (options) => system.request('POST', '/inspectEquipmentRental', { token: admin, body: rentalSpreadsheet(options) })

test('lê as células, o período e a filial da planilha, sem gravar nada', async () => {
    const [{ idBranch, branch }] = await system.tables.branch.findAll({ order: ['idBranch'] })
    const name = branch.toUpperCase()
    const { status, body } = await inspect({ branches: [name, name], above: [['Período: 30/03/2026 a 30/04/2026']] })

    assert.equal(status, 200)
    assert.deepEqual(body, { cell1: 'D4', cell2: 'O6', total: 2, ignored: 0, initPeriod: '2026-03-30', finishPeriod: '2026-04-30', idBranch })
    assert.equal(await system.tables.equipmentRental.count(), 0)
})

test('lê só a primeira tabela e informa quantas linhas ficaram na segunda', async () => {
    const line = (codProd) => ['', '', '', codProd, '', 'PL2', 'CENTRO', 'TECLADO', '', '', '', '', '', '', 5]
    const below = [[], ['Outros'], ['', '', '', 'Nº K&M', '', 'Proposta', 'Cliente', 'Descrição', '', '', '', '', '', '', 'Valor'], line(900), line(901), line(902)]
    const { body } = await inspect({ below })
    assert.deepEqual([body.cell1, body.cell2, body.total, body.ignored], ['D3', 'O5', 2, 3])
})

test('as células lidas importam só as linhas de equipamento, sem o total', async () => {
    const { body: { cell1, cell2 } } = await inspect()
    await system.request('POST', '/uploadFile', { token: admin, body: rentalSpreadsheet() })
    assert.equal((await system.request('POST', '/addEquipmentRental', { token: admin, body: { cell1, cell2, ...period } })).status, 200)

    const saved = await system.tables.equipmentRental.findAll({ raw: true })
    assert.deepEqual(saved.map(item => item.codProd), [100, 101])
    await system.tables.equipmentRental.destroy({ where: {} })
})

test('aceita a planilha de outra locadora, com outro título na coluna do código', async () => {
    const form = () => rentalSpreadsheet({ header: 'Patrimônio' })
    const { body: { cell1, cell2 } } = await inspect({ header: 'Patrimônio' })
    await system.request('POST', '/uploadFile', { token: admin, body: form() })
    assert.equal((await system.request('POST', '/addEquipmentRental', { token: admin, body: { cell1, cell2, ...period } })).status, 200)
    assert.equal(await system.tables.equipmentRental.count(), 2)
    await system.tables.equipmentRental.destroy({ where: {} })
})

test('deixa vazio o que a planilha não informa e avisa quando não reconhece a tabela', async () => {
    const { body } = await inspect({ branches: ['LOJA DESCONHECIDA'], above: [['Emitido em 05/05/2026']] })
    assert.deepEqual([body.initPeriod, body.finishPeriod, body.idBranch], [null, null, null])

    const unknown = await inspect({ header: 'Referência' })
    assert.equal(unknown.status, 400)
    assert.match(unknown.body.errorMessage, /Preencha os campos manualmente/)
})

test('importa a planilha com códigos, datas e valores certos', async () => {
    assert.equal((await importSpreadsheet()).status, 200)

    const { body } = await system.request('GET', '/findAllEquipmentRental', { token: admin })
    const item = body.find(rental => rental.codProd === 100)
    assert.equal(body.length, 2)
    assert.strictEqual(item.value, 1234.56)
    assert.equal(item.init.slice(0, 10), '2026-01-01')
    assert.equal(item.finish, null)
})

test('busca um aluguel pelo id e pelos filtros', async () => {
    const { idEquipmentRental } = await system.tables.equipmentRental.findOne({ where: { codProd: 200 } })
    const found = await system.request('GET', `/findEquipmentRentalId/${idEquipmentRental}`, { token: admin })
    assert.deepEqual([found.status, found.body.codProd], [200, 200])

    const { status, body } = await system.request('GET', '/findEquipmentRental', { token: admin })
    assert.deepEqual([status, body.length], [200, 2])
})

test('não importa o mesmo período duas vezes para a filial', async () => {
    assert.equal((await importSpreadsheet()).status, 400)
    assert.equal(await system.tables.equipmentRental.count(), 2)
})

test('exclui o período importado', async () => {
    assert.equal((await system.request('DELETE', '/deleteAllEquipmentRental', { token: admin, body: period })).status, 200)
    assert.equal(await system.tables.equipmentRental.count(), 0)
})

test('importa todas as linhas de uma planilha grande', async () => {
    const values = Array.from({ length: 400 }, (_, index) => [1000 + index, index + 0.5])
    const dates = { initPeriod: '2026-02-01', finishPeriod: '2026-02-28', idBranch: 1 }

    assert.equal((await importSpreadsheet(values, dates)).status, 200)
    assert.equal(await system.tables.equipmentRental.count(), 400)
})

test('se uma linha for recusada, nenhuma é gravada', async () => {
    await system.tables.equipmentRental.destroy({ where: {} })
    // O valor da segunda linha não cabe na coluna do banco
    const values = [[1, 10], [2, 1e15], [3, 10]]

    assert.equal((await importSpreadsheet(values)).status, 400)
    assert.equal(await system.tables.equipmentRental.count(), 0)
})
