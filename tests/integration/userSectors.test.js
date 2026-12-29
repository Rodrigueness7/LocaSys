const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { start } = require('../support/system')

let system, admin
before(async () => {
    system = await start()
    admin = await system.login('admin')
})
after(() => system?.stop())

const send = (method, route, body) => system.request(method, route, { token: admin, body })
const sectorsOf = async (idUser) => (await system.tables.userSector.findAll({ where: { idUser }, order: ['idSector'], raw: true })).map(item => item.idSector)

test('usuário pode ter mais de um setor, inclusive com o mesmo nome em filiais diferentes', async () => {
    assert.equal((await send('POST', '/addUser_sector', { idUser: 2, idSector: 1 })).status, 201)
    assert.equal((await send('POST', '/addUser_sector', { idUser: 2, idSector: 3 })).status, 201)
    assert.deepEqual(await sectorsOf(2), [1, 2, 3])
})

test('a lista traz o nome do usuário e do setor', async () => {
    const { status, body } = await send('GET', '/findAllUser_sector')
    const link = body.find(item => item.idUser === 1)

    assert.equal(status, 200)
    assert.equal(link.User.username, 'admin')
    assert.equal(link.Sector.sector, 'TI')
})

test('remove só o vínculo escolhido', async () => {
    const link = await system.tables.userSector.findOne({ where: { idUser: 2, idSector: 1 } })
    assert.equal((await send('DELETE', `/deleteUser_sector/${link.idUserSector}`)).status, 200)
    assert.deepEqual(await sectorsOf(2), [2, 3])
})

test('não aceita vínculo com setor que não existe', async () => {
    assert.equal((await send('POST', '/addUser_sector', { idUser: 2, idSector: 999 })).status, 400)
})

test('só inativa setor que nenhum usuário usa', async () => {
    assert.equal((await send('PUT', '/inactivateSector/2', { deletionDate: '01/01/2026' })).status, 400)
    assert.equal((await send('PUT', '/inactivateSector/4', { deletionDate: '01/01/2026' })).status, 200)
})
