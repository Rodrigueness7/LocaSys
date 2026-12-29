const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const Branch = require('../../model/Branch')
const Sector = require('../../model/Sector')
const Equipment = require('../../constant/tbEquipment')
const logService = require('../../service/logService')
const branchService = require('../../service/branchService')

const data = { branch: 'Matriz', uniqueIdentifier: 1 }
let current, branches, log

beforeEach(() => {
    current = savedItem({ idBranch: 1, branch: 'Matriz' })
    branches = stubModel(Branch, { found: current })
    stubModel(Sector)
    stubModel(Equipment)
    log = mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

test('cadastra e guarda como nulos os campos opcionais vazios', async () => {
    await branchService.create({ ...data, CNPJ: '', corporateName: '', idBranch: 99 }, 7)
    assert.deepEqual(argumentsOf(branches.create), [{ ...data, headquarter: null, CNPJ: null, corporateName: null }])
    assert.equal(argumentsOf(log)[0].idUser, 7)
})

test('exige nome e identificador', async () => {
    await assert.rejects(branchService.create({ ...data, branch: '' }), /Invalid branch/)
    await assert.rejects(branchService.create({ ...data, uniqueIdentifier: undefined }), /Invalid unique identifier/)
})

test('não cadastra nem atualiza com dados de outra filial', async () => {
    stubModel(Branch, { found: current, list: [{ branch: 'Filial 2' }, { branch: 'Filial 3' }] })
    await assert.rejects(branchService.create(data), /Branch already exist/)
    await assert.rejects(branchService.update(1, data), /already registered: \(Filial 2, Filial 3\)/)
    assert.equal(current.update.mock.callCount(), 0)
})

test('só muda o nome quando não há setor na filial', async () => {
    await branchService.update(1, { ...data, branch: 'Nova' }, 7)
    assert.equal(current.branch, 'Nova')

    stubModel(Sector, { repeated: {} })
    await assert.rejects(branchService.update(1, { ...data, branch: 'Outra' }), /cannot change the branch name/)
    await branchService.update(1, { ...data, branch: 'Nova', headquarter: 5 }, 7)
    assert.equal(current.headquarter, 5)
})

test('só inativa filial sem equipamento e sem setor', async () => {
    stubModel(Equipment, { count: 1 })
    await assert.rejects(branchService.inactivate(1, '29/12/2026'), /Equipment table/)
    stubModel(Equipment)
    stubModel(Sector, { count: 1 })
    await assert.rejects(branchService.inactivate(1, '29/12/2026'), /Sector table/)
    stubModel(Sector)
    await branchService.inactivate(1, '29/12/2026', 7)
    assert.equal(current.deletionDate, '2026-12-29')
})

test('filial inexistente devolve um erro claro', async () => {
    stubModel(Branch)
    await assert.rejects(branchService.findById(9), /Branch not found/)
    await assert.rejects(branchService.update(9, data), /Branch not found/)
    await assert.rejects(branchService.inactivate(9, '29/12/2026'), /Branch not found/)
})
