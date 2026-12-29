const { test, mock } = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const { requestOf, createResponse } = require('../support/unit')
const { verifyToken } = require('../../controller/auth')
const { DecryptToken } = require('../../constant/decodeToken')
const { cryptPassword, checkPassword } = require('../../constant/crypt')

const run = (authorization) => {
    const request = { headers: { authorization } }
    const response = createResponse()
    const next = mock.fn()
    verifyToken(request, response, next)
    return { request, response, calls: next.mock.callCount() }
}

test('token válido identifica o usuário e segue para a próxima etapa', () => {
    const { request, response, calls } = run(requestOf({ idUser: 7 }).headers.authorization)
    assert.equal(request.user.idUser, 7)
    assert.equal(calls, 1)
    assert.equal(response.statusCode, undefined)
})

test('token ausente, alterado, vencido ou de outra chave é recusado', () => {
    const refused = [
        undefined,
        requestOf().headers.authorization + 'x',
        jwt.sign({ idUser: 1 }, process.env.secret_key, { expiresIn: -1 }),
        jwt.sign({ idUser: 1 }, 'outra-chave')
    ]

    for (const authorization of refused) {
        const { response, calls } = run(authorization)
        assert.equal(response.statusCode, 401)
        assert.equal(calls, 0)
    }
})

test('lê os dados do usuário no token', () => {
    const data = DecryptToken(requestOf({ idUser: 7, idProfile: 2 }))
    assert.equal(data.idUser, 7)
    assert.equal(data.idProfile, 2)
})

test('a senha é guardada como hash e só a correta confere', async () => {
    const hash = await cryptPassword('Senha@123')
    assert.notEqual(hash, 'Senha@123')
    assert.equal(await checkPassword('Senha@123', hash), true)
    assert.equal(await checkPassword('Senha@124', hash), false)
})
