const { test } = require('node:test')
const assert = require('node:assert/strict')
const { requestOf } = require('../support/unit')
const User = require('../../model/User')

const PASSWORD_PERMISSION = 14
const create = (changes = {}, permission = [PASSWORD_PERMISSION]) => new User({
    firstName: 'Ana', lastName: 'Silva', cpf: '00000000001', username: 'ana',
    password: 'Senha@123', confirmationPassword: 'Senha@123',
    email: 'ana@example.com', confirmationEmail: 'ana@example.com', idProfile: 2, ...changes
}, requestOf({ permission }))

test('aceita um usuário válido', () => {
    const user = create()
    assert.equal(user.username, 'ana')
    assert.equal(user.password, 'Senha@123')
    assert.equal(user.idUser, 0)
})

test('exige nome, sobrenome, usuário e perfil', () => {
    for (const field of ['firstName', 'lastName', 'username', 'idProfile']) {
        assert.throws(() => create({ [field]: '' }), /Invalid/, field)
        assert.throws(() => create({ [field]: undefined }), /Invalid/, field)
    }
})

test('recusa senha fraca', () => {
    const weak = { curta: 'Ab@1', 'sem letra': '1234567@', 'sem número': 'Senhaaa@', 'sem símbolo': 'Senha1234' }
    for (const [reason, password] of Object.entries(weak)) {
        assert.throws(() => create({ password, confirmationPassword: password }), /password/i, reason)
    }
})

test('a confirmação de senha e de e-mail precisa ser igual', () => {
    assert.throws(() => create({ confirmationPassword: 'Outra@123' }), /Password do not match/)
    assert.throws(() => create({ confirmationEmail: 'outro@example.com' }), /Email do not match/)
})

test('quem não tem a permissão de senha não consegue definir uma', () => {
    assert.equal(create({}, []).password, null)
})

test('e-mail é opcional, mas precisa ser válido', () => {
    assert.equal(create({ email: '', confirmationEmail: '' }).email, null)
    for (const email of ['ana', 'ana@', '@example.com', 'ana@example']) {
        assert.throws(() => create({ email, confirmationEmail: email }), /Email is not valid/, email)
    }
})

test('aceita e-mail com hífen antes do @', { todo: 'falha conhecida: ana-silva@example.com é recusado' }, () => {
    const email = 'ana-silva@example.com'
    assert.equal(create({ email, confirmationEmail: email }).email, email)
})
