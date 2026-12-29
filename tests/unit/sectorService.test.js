const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
require('../support/unit')
const Sector = require('../../model/Sector')
const Equipment = require('../../constant/tbEquipment')
const UserSector = require('../../constant/tbUsers_sectors')
const logService = require('../../service/logService')
const sectorService = require('../../service/sectorService')

const ID_USER = 7
let current, log

// Situação padrão: o setor existe, não se repete e ninguém o usa
beforeEach(() => {
    current = { idSector: 1, sector: 'TI', update: mock.fn(async function (values) { Object.assign(this, values) }) }
    mock.method(Sector, 'findByPk', async () => current)
    mock.method(Sector, 'findOne', async () => null)
    mock.method(Sector, 'create', async () => {})
    mock.method(Equipment, 'findOne', async () => null)
    mock.method(Equipment, 'count', async () => 0)
    mock.method(UserSector, 'count', async () => 0)
    log = mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

test('cadastra só os campos do setor e registra quem fez', async () => {
    await sectorService.create({ sector: 'RH', idBranch: 2, idSector: 99, deletionDate: 'x' }, ID_USER)

    assert.deepEqual(Sector.create.mock.calls[0].arguments, [{ sector: 'RH', idBranch: 2 }])
    assert.deepEqual(log.mock.calls[0].arguments, [{ action: 'Adicionado', description: 'Adicionado Setor RH', idUser: ID_USER }])
})

test('exige nome e filial antes de consultar o banco', async () => {
    await assert.rejects(sectorService.create({ sector: '', idBranch: 1 }), /Invalid sector/)
    await assert.rejects(sectorService.create({ sector: 'RH' }), /Invalid Branch id/)
    await assert.rejects(sectorService.update(1, { sector: '', idBranch: 1 }), /Invalid sector/)
    assert.equal(Sector.findOne.mock.callCount(), 0)
})

test('não cadastra setor repetido na filial', async () => {
    mock.method(Sector, 'findOne', async () => ({ sector: 'RH' }))
    await assert.rejects(sectorService.create({ sector: 'RH', idBranch: 1 }, ID_USER), /Sector already exist/)
    assert.equal(Sector.create.mock.callCount(), 0)
    assert.equal(log.mock.callCount(), 0)
})

test('atualiza o setor', async () => {
    await sectorService.update(1, { sector: 'RH', idBranch: 2, uniqueIdentifier: 5 }, ID_USER)
    assert.deepEqual(current.update.mock.calls[0].arguments, [{ sector: 'RH', idBranch: 2 }])
    assert.equal(log.mock.calls[0].arguments[0].description, 'Atualizado Setor RH')
})

test('não atualiza setor com equipamento, com nome repetido ou que não existe', async () => {
    const data = { sector: 'RH', idBranch: 1 }

    mock.method(Equipment, 'findOne', async () => ({}))
    await assert.rejects(sectorService.update(1, data), /Exist equipments in the sectors/)

    mock.method(Equipment, 'findOne', async () => null)
    mock.method(Sector, 'findOne', async () => ({ sector: 'RH' }))
    await assert.rejects(sectorService.update(1, data), /Exist already sector registered: \(RH\)/)

    mock.method(Sector, 'findOne', async () => null)
    mock.method(Sector, 'findByPk', async () => null)
    await assert.rejects(sectorService.update(1, data), /Sector not found/)

    assert.equal(current.update.mock.callCount(), 0)
})

test('inativa com a data informada', async () => {
    await sectorService.inactivate(1, '29/12/2026', ID_USER)
    assert.deepEqual(current.update.mock.calls[0].arguments, [{ deletionDate: '2026-12-29' }])
    assert.equal(log.mock.calls[0].arguments[0].description, 'Deletado Setor TI')
})

test('não inativa setor em uso por equipamento ou usuário', async () => {
    mock.method(Equipment, 'count', async () => 1)
    await assert.rejects(sectorService.inactivate(1, '29/12/2026'), /Equipment table/)

    mock.method(Equipment, 'count', async () => 0)
    mock.method(UserSector, 'count', async () => 1)
    await assert.rejects(sectorService.inactivate(1, '29/12/2026'), /User table/)

    assert.equal(current.update.mock.callCount(), 0)
})
