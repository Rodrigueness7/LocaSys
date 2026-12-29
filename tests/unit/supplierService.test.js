const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const Supplier = require('../../model/Supplier')
const Contact = require('../../constant/tbContact')
const Equipment = require('../../constant/tbEquipment')
const logService = require('../../service/logService')
const supplierService = require('../../service/supplierService')

const data = { supplier: 'Fornecedor', CNPJ: '1', zipCode: '1', state: 'SP', city: 'Cidade' }
let current, suppliers

beforeEach(() => {
    current = savedItem({ idSupplier: 1, ...data })
    suppliers = stubModel(Supplier, { found: current })
    stubModel(Contact)
    stubModel(Equipment)
    mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

test('cadastra com os campos opcionais nulos', async () => {
    await supplierService.create(data, 7)
    assert.deepEqual(argumentsOf(suppliers.create), [{ ...data, email: null, contact: null, telephone: null, address: null }])
})

test('exige nome, CNPJ, CEP, estado e cidade, e recusa e-mail inválido', async () => {
    for (const field of Object.keys(data)) {
        await assert.rejects(supplierService.create({ ...data, [field]: '' }), /Invalid/, field)
    }
    await assert.rejects(supplierService.create({ ...data, email: 'invalido' }), /Email is not valid/)
})

test('não aceita fornecedor repetido', async () => {
    stubModel(Supplier, { found: current, repeated: { supplier: 'Outro' } })
    await assert.rejects(supplierService.create(data), /Exist already supplier/)
    await assert.rejects(supplierService.update(1, data), /registered: \(Outro\)/)
})

test('muda o CNPJ só enquanto não há equipamento do fornecedor', async () => {
    assert.deepEqual(await supplierService.update(1, { ...data, CNPJ: '2' }, 7), { inUse: false })
    assert.equal(current.CNPJ, '2')

    stubModel(Equipment, { repeated: {} })
    assert.deepEqual(await supplierService.update(1, { ...data, CNPJ: '3', city: 'Nova' }, 7), { inUse: true })
    assert.deepEqual([current.CNPJ, current.city], ['2', 'Nova'])
})

test('só inativa fornecedor sem contato e sem equipamento', async () => {
    stubModel(Contact, { count: 1 })
    await assert.rejects(supplierService.inactivate(1, '29/12/2026'), /Contact table/)
    stubModel(Contact)
    stubModel(Equipment, { count: 1 })
    await assert.rejects(supplierService.inactivate(1, '29/12/2026'), /Equipment table/)
    stubModel(Equipment)
    await supplierService.inactivate(1, '29/12/2026', 7)
    assert.equal(current.deletionDate, '2026-12-29')
})
