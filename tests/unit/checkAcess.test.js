const { test, mock, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { requestOf, createResponse } = require('../support/unit')
const Profile_permission = require('../../model/Profile_permission')
const { checkAcess } = require('../../controller/checkAcess')

afterEach(() => mock.restoreAll())

const run = async (permission, { method = 'GET', requiredAction } = {}) => {
    const select = mock.method(Profile_permission, 'select', async () => permission)
    const response = createResponse()
    const next = mock.fn()
    await checkAcess('equipment', requiredAction)(requestOf({ idProfile: 5 }, { method }), response, next)
    return { response, allowed: next.mock.callCount() === 1, search: select.mock.calls[0]?.arguments }
}

test('libera só quando a permissão está marcada', async () => {
    assert.equal((await run({ allow: true })).allowed, true)
})

test('bloqueia permissão desmarcada ou que não existe', async () => {
    for (const permission of [{ allow: false }, { allow: undefined }, null]) {
        const { response, allowed } = await run(permission)
        assert.equal(allowed, false)
        assert.equal(response.statusCode, 403)
        mock.restoreAll()
    }
})

test('cada método HTTP procura a ação correspondente do perfil', async () => {
    for (const [method, action] of [['GET', 'Ler'], ['POST', 'Adicionar'], ['PUT', 'Atualizar'], ['DELETE', 'Deletar']]) {
        const { search } = await run({ allow: true }, { method })
        assert.deepEqual(search, [5, action, 'equipment'])
        mock.restoreAll()
    }
})

test('a rota pode exigir uma ação específica', async () => {
    const { search } = await run({ allow: true }, { method: 'POST', requiredAction: 'Ler' })
    assert.deepEqual(search, [5, 'Ler', 'equipment'])
})

test('erro ao consultar a permissão bloqueia o acesso', async () => {
    mock.method(Profile_permission, 'select', async () => { throw new Error('banco fora do ar') })
    const response = createResponse()
    const next = mock.fn()
    await checkAcess('equipment')(requestOf({}, { method: 'GET' }), response, next)
    assert.equal(next.mock.callCount(), 0)
    assert.equal(response.statusCode, 403)
})
