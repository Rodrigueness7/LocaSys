const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { Op } = require('sequelize')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const { USER_PASSWORD } = require('../../constant/permissionIds')
const { checkPassword } = require('../../constant/crypt')
const User = require('../../model/User')
const Equipment = require('../../model/Equipment')
const logService = require('../../service/logService')
const userService = require('../../service/userService')

const admin = { idUser: 7, permission: [USER_PASSWORD] }
const withoutPassword = { idUser: 8, permission: [] }
const data = {
    firstName: 'Ana', lastName: 'Silva', cpf: '00000000001', username: 'ana',
    password: 'Senha@123', confirmationPassword: 'Senha@123',
    email: 'ana@example.com', confirmationEmail: 'ana@example.com', idProfile: 2
}
let current, users

beforeEach(() => {
    current = savedItem({ idUser: 1, username: 'ana', firstName: 'Ana', password: 'hash-antigo' })
    users = stubModel(User, { found: current })
    stubModel(Equipment)
    mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

const created = () => argumentsOf(users.create)[0]

test('cadastra guardando a senha como hash e sem as confirmações', async () => {
    await userService.create(data, admin)
    const { password, ...values } = created()
    assert.equal(await checkPassword('Senha@123', password), true)
    assert.deepEqual(values, { firstName: 'Ana', lastName: 'Silva', cpf: '00000000001', username: 'ana', email: 'ana@example.com', idProfile: 2 })
})

test('exige nome, sobrenome, CPF, usuário e perfil', async () => {
    for (const field of ['firstName', 'lastName', 'cpf', 'username', 'idProfile']) {
        await assert.rejects(userService.create({ ...data, [field]: undefined }, admin), /Invalid/, field)
    }
})

test('recusa senha fraca', async () => {
    const weak = { curta: 'Ab@1', 'sem letra': '1234567@', 'sem número': 'Senhaaa@', 'sem símbolo': 'Senha1234' }
    for (const [reason, password] of Object.entries(weak)) {
        await assert.rejects(userService.create({ ...data, password, confirmationPassword: password }, admin), /password must/i, reason)
    }
})

test('a confirmação de senha e de e-mail precisa ser igual', async () => {
    await assert.rejects(userService.create({ ...data, confirmationPassword: 'Outra@123' }, admin), /Password do not match/)
    await assert.rejects(userService.create({ ...data, confirmationEmail: 'outro@example.com' }, admin), /Email do not match/)
})

test('quem não tem a permissão de senha não consegue definir nem trocar uma', async () => {
    await userService.create(data, withoutPassword)
    assert.equal(created().password, null)

    await userService.update(1, data, withoutPassword)
    assert.equal(current.password, 'hash-antigo')
})

test('e-mail é opcional, aceita hífen e recusa formato inválido', async () => {
    await userService.create({ ...data, email: '', confirmationEmail: '' }, admin)
    assert.equal(created().email, null)

    const email = 'ana-silva@example.com'
    await userService.create({ ...data, email, confirmationEmail: email }, admin)
    assert.equal(argumentsOf(users.create, 1)[0].email, email)

    for (const invalid of ['ana', 'ana@', '@example.com', 'ana@example']) {
        await assert.rejects(userService.create({ ...data, email: invalid, confirmationEmail: invalid }, admin), /Email is not valid/, invalid)
    }
})

test('não repete usuário nem e-mail, mas vários podem ficar sem e-mail', async () => {
    await userService.create({ ...data, email: '' }, admin)
    assert.deepEqual(argumentsOf(users.findAll)[0].where[Op.or], [{ username: 'ana' }])

    stubModel(User, { found: current, list: [{ username: 'outra' }] })
    await assert.rejects(userService.create(data, admin), /already registered/)
    await assert.rejects(userService.update(1, data, admin), /registered: \(outra\)/)
})

test('atualiza sem apagar a senha quando nenhuma é enviada', async () => {
    assert.deepEqual(await userService.update(1, { ...data, firstName: 'Maria', password: null }, admin), { hasEquipment: false })
    assert.deepEqual([current.firstName, current.password], ['Maria', 'hash-antigo'])
})

test('com equipamento, só muda CPF, e-mail, perfil e senha', async () => {
    stubModel(Equipment, { repeated: {} })
    assert.deepEqual(await userService.update(1, { ...data, firstName: 'Maria', username: 'maria', cpf: '9' }, admin), { hasEquipment: true })
    assert.deepEqual([current.firstName, current.username, current.cpf], ['Ana', 'ana', '9'])
    assert.equal(await checkPassword('Senha@123', current.password), true)
})

test('inativa e recusa usuário inexistente', async () => {
    await userService.inactivate(1, '29/12/2026', admin)
    assert.equal(current.deletionDate, '2026-12-29')

    stubModel(Equipment, { count: 2 })
    await assert.rejects(userService.inactivate(1, '29/12/2026', admin), /o usuário tem 2 equipamento/)
    assert.equal(current.update.mock.callCount(), 1)
    stubModel(Equipment)

    stubModel(User)
    await assert.rejects(userService.inactivate(9, '29/12/2026', admin), /User not found/)
    await assert.rejects(userService.update(9, data, admin), /User not found/)
})
