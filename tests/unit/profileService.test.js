const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const Profile = require('../../model/Profile')
const User = require('../../constant/tbUser')
const logService = require('../../service/logService')
const profileService = require('../../service/profileService')

let current, profiles

beforeEach(() => {
    current = savedItem({ idProfile: 3, profile: 'Gestor' })
    profiles = stubModel(Profile, { found: current })
    stubModel(User)
    mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

test('cadastra, atualiza e exclui', async () => {
    await profileService.create({ profile: 'Gestor' }, 7)
    assert.deepEqual(argumentsOf(profiles.create), [{ profile: 'Gestor' }])

    await profileService.update('3', { profile: 'Gerente' }, 7)
    assert.equal(current.profile, 'Gerente')

    await profileService.remove('3', 7)
    assert.equal(current.destroy.mock.callCount(), 1)
})

test('exige o nome e não aceita repetido', async () => {
    await assert.rejects(profileService.create({ profile: '' }), /Invalid profile/)
    stubModel(Profile, { found: current, repeated: {} })
    await assert.rejects(profileService.create({ profile: 'Gestor' }), /already exist/)
    await assert.rejects(profileService.update('3', { profile: 'Usuario' }), /registered: \(Usuario\)/)
})

test('Administrador e Usuario não podem ser renomeados nem excluídos', async () => {
    for (const [idProfile, profile] of [['1', 'Administrador'], ['2', 'Usuario']]) {
        await assert.rejects(profileService.update(idProfile, { profile: 'Outro' }), /not can altered name/)
        await assert.rejects(profileService.remove(idProfile), /not can removed/)
        await profileService.update(idProfile, { profile }, 7)
    }
    assert.equal(current.destroy.mock.callCount(), 0)
})

test('não altera nem exclui perfil com usuário', async () => {
    stubModel(User, { repeated: {}, count: 1 })
    await assert.rejects(profileService.update('3', { profile: 'Novo' }), /Exist user registered/)
    await assert.rejects(profileService.remove('3'), /User table/)
})
