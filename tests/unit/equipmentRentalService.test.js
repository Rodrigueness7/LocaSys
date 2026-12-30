const { test, beforeEach, afterEach, mock } = require('node:test')
const assert = require('node:assert/strict')
const xlsx = require('xlsx')
const { stubModel, argumentsOf } = require('../support/unit')
const EquipmentRental = require('../../model/EquipmentRental')
const Branch = require('../../model/Branch')
const logService = require('../../service/logService')
const equipmentRentalService = require('../../service/equipmentRentalService')

const period = { idBranch: 1, initPeriod: '2026-01-01', finishPeriod: '31/01/2026' }
const row = { codProd: 100, proposal: 'P1', description: 'Notebook', value: 10, init: '01/01/2026', finish: null }
let rentals
beforeEach(() => { rentals = stubModel(EquipmentRental) })
afterEach(() => mock.restoreAll())

test('grava todas as linhas em um comando só, com o período informado', async () => {
    await equipmentRentalService.createAll([row, { ...row, codProd: 200 }], period)
    assert.equal(rentals.bulkCreate.mock.callCount(), 1)

    const [saved] = argumentsOf(rentals.bulkCreate)
    assert.deepEqual(saved.map(item => item.codProd), [100, 200])
    assert.deepEqual([saved[0].init, saved[0].finish, saved[0].finishPeriod], [new Date('2026-01-01'), null, new Date('2026-01-31')])
})

test('uma linha inválida impede a gravação de todas', async () => {
    const invalid = { codProd: ['ABC', undefined], proposal: [5, undefined], description: [5, undefined], value: [undefined] }
    for (const [field, values] of Object.entries(invalid)) {
        for (const value of values) {
            await assert.rejects(equipmentRentalService.createAll([row, { ...row, [field]: value }], period), /Invalid/, field)
        }
    }
    assert.equal(rentals.bulkCreate.mock.callCount(), 0)
})

const spreadsheet = (...texts) => {
    const rows = [['Nº K&M', 'Cliente', 'Descrição', 'Valor'], ...texts.map(text => [100, text, 'MONITOR', 10])]
    const book = xlsx.utils.book_new()
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(rows), 'Dados')
    return { buffer: xlsx.write(book, { type: 'buffer', bookType: 'xlsx' }) }
}

test('reconhece a filial mesmo escrita de outro jeito, mas nunca escolhe entre duas', async () => {
    stubModel(Branch, { list: [{ idBranch: 1, branch: 'Mega Center' }, { idBranch: 2, branch: 'Coqueiro-53' }, { idBranch: 3, branch: 'Matriz A' }, { idBranch: 4, branch: 'Matriz B' }] })
    const branchOf = async (...texts) => (await equipmentRentalService.inspectSpreadsheet(spreadsheet(...texts))).idBranch

    assert.equal(await branchOf('MEGA CENTER', 'MEGA CENTER'), 1)
    assert.equal(await branchOf('COQUEIRO'), 2)
    assert.equal(await branchOf('MATRIZ'), null)
    assert.equal(await branchOf('MEGA CENTER', 'COQUEIRO'), null)
})

test('exige filial e período, e recusa planilha vazia ou período já importado', async () => {
    for (const field of Object.keys(period)) {
        await assert.rejects(equipmentRentalService.createAll([row], { ...period, [field]: undefined }), /Invalid/, field)
    }
    await assert.rejects(equipmentRentalService.createAll([], period), /There is no data/)

    rentals = stubModel(EquipmentRental, { repeated: {} })
    await assert.rejects(equipmentRentalService.createAll([row], period), /This period already exists/)
    assert.equal(rentals.bulkCreate.mock.callCount(), 0)
})

test('exclui o período e avisa quando não há nada para excluir', async () => {
    stubModel(Branch, { found: { branch: 'Matriz' } })
    const log = mock.method(logService, 'register', async () => {})
    mock.method(EquipmentRental, 'destroy', async () => 2)
    await equipmentRentalService.removePeriod(period, 7)
    assert.equal(argumentsOf(log)[0].description, 'Deletado a tabela do período: 01/01/2026 à 31/01/2026 da Matriz')

    mock.method(EquipmentRental, 'destroy', async () => 0)
    await assert.rejects(equipmentRentalService.removePeriod(period, 7), /There is no data/)
})
