const { test, before, afterEach, mock } = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const { stubModel } = require('../support/unit')
const { cryptPassword } = require('../../constant/crypt')
const User = require('../../model/User')
const ProfilePermission = require('../../model/Profile_permission')
const authService = require('../../service/authService')

let user
before(async () => {
    user = { idUser: 1, username: 'ana', idProfile: 2, deletionDate: null, password: await cryptPassword('Senha@123') }
})
afterEach(() => mock.restoreAll())

test('o token leva o usuário, o perfil e as permissões liberadas', async () => {
    stubModel(User, { repeated: user })
    stubModel(ProfilePermission, { list: [{ idPermission: 1 }, { idPermission: 6 }] })

    const token = await authService.login('ana', 'Senha@123')
    const { idUser, idProfile, permission } = jwt.verify(token, process.env.secret_key)
    assert.deepEqual({ idUser, idProfile, permission }, { idUser: 1, idProfile: 2, permission: [1, 6] })
})

test('usuário inexistente, inativado, sem senha ou com senha errada recebe a mesma recusa', async () => {
    const attempts = [
        [null, 'Senha@123'],
        [{ ...user, deletionDate: new Date() }, 'Senha@123'],
        [{ ...user, password: null }, 'Senha@123'],
        [user, 'Errada@123']
    ]
    for (const [found, password] of attempts) {
        stubModel(User, { repeated: found })
        await assert.rejects(authService.login('ana', password), /^Error: Username or password invalid$/)
        mock.restoreAll()
    }
})

test('login sem senha ou sem usuário não gera erro técnico', async () => {
    stubModel(User)
    await assert.rejects(authService.login('ana'), /at least 8 characters/)
    await assert.rejects(authService.login(undefined, 'Senha@123'), /Username or password invalid/)
})
