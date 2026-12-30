const { test, beforeEach, afterEach, mock } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, argumentsOf } = require('../support/unit')
const ProfilePermission = require('../../model/Profile_permission')
const Profile = require('../../model/Profile')
const profilePermissionService = require('../../service/profilePermissionService')

let saved
beforeEach(() => {
    saved = stubModel(ProfilePermission)
    stubModel(Profile, { repeated: { idProfile: 3 } })
})
afterEach(() => mock.restoreAll())

test('grava todas as permissões do perfil em um comando só', async () => {
    await profilePermissionService.create([
        { profile: 'Gestor', idPermission: 1, allow: true },
        { profile: 'Gestor', idPermission: 2 }
    ])
    assert.deepEqual(argumentsOf(saved.bulkCreate), [[
        { idProfile: 3, idPermission: 1, allow: true },
        { idProfile: 3, idPermission: 2, allow: false }
    ]])
})

test('não grava nada se o perfil não existe, falta a permissão ou ela já existe', async () => {
    await assert.rejects(profilePermissionService.create([]), /invalid Profile Id/)
    await assert.rejects(profilePermissionService.create([{ profile: 'Gestor', idPermission: 1 }, { profile: 'Gestor' }]), /Invalid Permission id/)

    saved = stubModel(ProfilePermission, { repeated: {} })
    await assert.rejects(profilePermissionService.create([{ profile: 'Gestor', idPermission: 1 }]), /already exists for this profile/)

    stubModel(Profile)
    await assert.rejects(profilePermissionService.create([{ profile: 'Nenhum', idPermission: 1 }]), /invalid Profile Id/)
    assert.equal(saved.bulkCreate.mock.callCount(), 0)
})

test('marca e desmarca só as permissões enviadas', async () => {
    await profilePermissionService.update([
        { idProfile_permission: 1, allow: true }, { idProfile_permission: 2, allow: false }, { idProfile_permission: 3, allow: true }
    ])
    assert.deepEqual(argumentsOf(saved.update, 0), [{ allow: true }, { where: { idProfile_permission: [1, 3] } }])
    assert.deepEqual(argumentsOf(saved.update, 1), [{ allow: false }, { where: { idProfile_permission: [2] } }])
})

test('não envia comando sem permissões para alterar', async () => {
    await profilePermissionService.update([{ idProfile_permission: 1, allow: true }])
    assert.equal(saved.update.mock.callCount(), 1)
})

test('não apaga as permissões dos perfis do sistema', async () => {
    await assert.rejects(profilePermissionService.removeByProfile('1'), /cannot delete permission/)
    await assert.rejects(profilePermissionService.removeByProfile('2'), /cannot delete permission/)
    assert.equal(saved.destroy.mock.callCount(), 0)

    await profilePermissionService.removeByProfile('3')
    assert.deepEqual(argumentsOf(saved.destroy), [{ where: { idProfile: '3' } }])
})
