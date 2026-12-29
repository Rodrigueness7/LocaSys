const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { start, PASSWORD } = require('../support/system')

let system
before(async () => { system = await start() })
after(() => system?.stop())

const login = (username, password) => system.request('POST', '/login', { body: { username, password } })

test('usuário ativo entra e recebe um token', async () => {
    const { status, body } = await login('admin', PASSWORD)
    assert.equal(status, 200)
    assert.ok(body.token)
})

test('senha errada, usuário inexistente e usuário inativado recebem a mesma recusa', async () => {
    const answers = [
        await login('admin', 'Errada@123'),
        await login('naoexiste', PASSWORD),
        await login('inativo', PASSWORD)
    ]

    for (const { status, body } of answers) {
        assert.equal(status, 400)
        assert.equal(body.errorMessage, 'Username or password invalid')
        assert.equal(body.token, undefined)
    }
})

test('rota protegida recusa quem não tem token ou tem token inválido', async () => {
    assert.equal((await system.request('GET', '/findAllEquipment')).status, 401)
    assert.equal((await system.request('GET', '/findAllEquipment', { token: 'invalido' })).status, 401)
})

test('o hash das senhas não é devolvido para ninguém', async () => {
    const token = await system.login('admin')
    const { body: list } = await system.request('GET', '/findAllUser', { token })
    const { body: user } = await system.request('GET', '/findIdUser/2', { token })

    assert.ok(list.length > 0)
    assert.ok([...list, user].every(item => !('password' in item)))
})
