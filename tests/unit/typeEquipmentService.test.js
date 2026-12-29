const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const TypeEquipment = require('../../model/TypeEquipment')
const Equipment = require('../../constant/tbEquipment')
const logService = require('../../service/logService')
const typeEquipmentService = require('../../service/typeEquipmentService')

let current, types

beforeEach(() => {
    current = savedItem({ idTypeEquipment: 1, typeEquipment: 'Notebook' })
    types = stubModel(TypeEquipment, { found: current })
    stubModel(Equipment)
    mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

test('cadastra, atualiza e exclui', async () => {
    await typeEquipmentService.create({ typeEquipment: 'Mouse' }, 7)
    assert.deepEqual(argumentsOf(types.create), [{ typeEquipment: 'Mouse' }])

    await typeEquipmentService.update(1, { typeEquipment: 'Monitor' }, 7)
    assert.equal(current.typeEquipment, 'Monitor')

    await typeEquipmentService.remove(1, 7)
    assert.equal(current.destroy.mock.callCount(), 1)
})

test('exige o nome e não aceita repetido', async () => {
    await assert.rejects(typeEquipmentService.create({}), /Invalid type Equipment/)
    stubModel(TypeEquipment, { found: current, repeated: {} })
    await assert.rejects(typeEquipmentService.create({ typeEquipment: 'Mouse' }), /Exist already type Equipment/)
    await assert.rejects(typeEquipmentService.update(1, { typeEquipment: 'Mouse' }), /registered: \(Mouse\)/)
})

test('não altera nem exclui tipo usado por equipamento', async () => {
    stubModel(Equipment, { repeated: {}, count: 1 })
    await assert.rejects(typeEquipmentService.update(1, { typeEquipment: 'Mouse' }), /Exist equipment registered/)
    await assert.rejects(typeEquipmentService.remove(1), /Equipment table/)
    assert.equal(current.destroy.mock.callCount(), 0)
})
