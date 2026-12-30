const { test, beforeEach, afterEach, mock } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const UserSector = require('../../model/Users_sectors')
const userSectorService = require('../../service/userSectorService')

let current, links
beforeEach(() => {
    current = savedItem({ idUserSector: 1, idUser: 1, idSector: 1 })
    links = stubModel(UserSector, { found: current })
})
afterEach(() => mock.restoreAll())

test('cria, altera e remove o vínculo', async () => {
    await userSectorService.create({ idUser: 2, idSector: 3, outro: 'x' })
    assert.deepEqual(argumentsOf(links.create), [{ idUser: 2, idSector: 3 }])

    await userSectorService.update(1, { idUser: 1, idSector: 5 })
    assert.equal(current.idSector, 5)

    await userSectorService.remove(1)
    assert.equal(current.destroy.mock.callCount(), 1)
})

test('exige usuário e setor, e avisa quando o vínculo não existe', async () => {
    await assert.rejects(userSectorService.create({ idSector: 1 }), /Invalid User id/)
    await assert.rejects(userSectorService.create({ idUser: 1 }), /Invalid Sector id/)
    stubModel(UserSector)
    await assert.rejects(userSectorService.remove(9), /User sector not found/)
})
