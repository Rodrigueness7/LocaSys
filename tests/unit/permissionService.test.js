const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { Op } = require('sequelize')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const Permission = require('../../model/Permission')
const logService = require('../../service/logService')
const permissionService = require('../../service/permissionService')

const data = { permission: 'Ler', section: 'nova' }
let current, permissions

beforeEach(() => {
    current = savedItem({ idPermission: 1, permission: 'Ler', section: 'equipment' })
    permissions = stubModel(Permission, { found: current })
    mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

test('cadastra e exige ação e seção', async () => {
    await permissionService.create(data, 7)
    assert.deepEqual(argumentsOf(permissions.create), [data])
    await assert.rejects(permissionService.create({ section: 'nova' }), /Invalid permission/)
    await assert.rejects(permissionService.create({ permission: 'Ler' }), /Invalid section/)
})

test('a repetição considera a ação junto com a seção', async () => {
    await permissionService.update(1, { permission: 'Adicionar' }, 7)
    assert.deepEqual(argumentsOf(permissions.findOne)[0].where, { permission: 'Adicionar', section: 'equipment', idPermission: { [Op.ne]: 1 } })

    stubModel(Permission, { found: current, repeated: {} })
    await assert.rejects(permissionService.create(data), /exist already permission/)
    await assert.rejects(permissionService.update(1, data), /registered: \(Ler\)/)
})

test('exclui a permissão', async () => {
    await permissionService.remove(1, 7)
    assert.equal(current.destroy.mock.callCount(), 1)
})
