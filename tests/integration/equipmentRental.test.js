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
