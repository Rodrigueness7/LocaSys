const { test, mock } = require('node:test')
const assert = require('node:assert/strict')
const { createResponse } = require('../support/unit')
const Log = require('../../model/Log')
const logService = require('../../service/logService')
const { handleRequest } = require('../../controller/handleRequest')

test('responde com o resultado e o status definido', async () => {
    const response = createResponse()
    await handleRequest(async (req) => ({ id: req.params.id }), 201)({ params: { id: 1 } }, response)
    assert.deepEqual([response.statusCode, response.body], [201, { id: 1 }])
})

test('erro na regra de negócio vira resposta 400 com a mensagem', async () => {
    const response = createResponse()
    await handleRequest(async () => { throw new Error('Sector already exist') })({}, response)
    assert.deepEqual([response.statusCode, response.body], [400, { errorMessage: 'Sector already exist' }])
})

test('falha ao gravar o log não interrompe a operação', async () => {
    mock.method(Log.prototype, 'insertLog', async () => { throw new Error('banco fora do ar') })
    const warning = mock.method(console, 'error', () => {})
    await logService.register({ action: 'Adicionado', description: 'Setor', idUser: 1 })
    assert.equal(warning.mock.callCount(), 1)
    mock.restoreAll()
})
