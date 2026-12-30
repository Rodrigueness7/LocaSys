const { test, beforeEach, afterEach, mock } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const { EQUIPMENT_VALUE } = require('../../constant/permissionIds')
const Equipment = require('../../model/Equipment')
const EquipmentHistory = require('../../model/EquipmentHistory')
const equipmentHistoryService = require('../../service/equipmentHistoryService')

const data = { idEquipment: 1, idBranch: 1, value: 0, entryDate: '31/01/2026' }
const admin = { permission: [EQUIPMENT_VALUE] }
let current, histories
beforeEach(() => {
    current = savedItem({ idEquipmentHistory: 1 })
    histories = stubModel(EquipmentHistory, { found: current })
})
afterEach(() => mock.restoreAll())

test('grava o histórico, aceitando valor zero e equipamento sem usuário', async () => {
    await equipmentHistoryService.create({ ...data, idUser: '', idSector: null }, admin)
    assert.deepEqual(argumentsOf(histories.create), [{
        idEquipment: 1, reason: null, idUser: null, idSector: null, idBranch: 1, value: 0,
        entryDate: new Date('2026-01-31'), returnDate: null
    }])
})

test('exige equipamento, filial e valor', async () => {
    for (const field of ['idEquipment', 'idBranch', 'value']) {
        await assert.rejects(equipmentHistoryService.create({ ...data, [field]: undefined }, admin), /Invalid/, field)
    }
})

test('sem a permissão de valor, grava o valor atual do equipamento e ignora o enviado', async () => {
    stubModel(Equipment, { found: { value: 50 } })
    await equipmentHistoryService.create({ ...data, value: null }, { permission: [] })
    await equipmentHistoryService.create({ ...data, value: 999 }, { permission: [] })
    assert.deepEqual(histories.create.mock.calls.map(call => call.arguments[0].value), [50, 50])
})

test('corrige um histórico existente', async () => {
    await equipmentHistoryService.update(1, { ...data, reason: 'Corrigido', returnDate: '2026-02-28' })
    assert.equal(current.reason, 'Corrigido')
    assert.deepEqual(current.returnDate, new Date('2026-02-28'))

    stubModel(EquipmentHistory)
    await assert.rejects(equipmentHistoryService.update(9, data), /Equipment history not found/)
})
