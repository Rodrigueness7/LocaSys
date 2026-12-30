const { test, before, after, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { start } = require('../support/system')

let system, admin, common
before(async () => {
    system = await start()
    admin = await system.login('admin')
    common = await system.login('comum')
})
after(() => system?.stop())

const data = (changes = {}) => ({
    codProd: 100, equipment: 'Dell', idTypeEquipment: 1, value: 1234.56, idBranch: 1,
    idUser: 2, idSector: 2, idSupplier: 1, entryDate: '2026-01-31', idSituation: 1, ...changes
})
const send = (method, route, body) => system.request(method, route, { token: admin, body })
const find = (idEquipment = 1) => system.tables.equipment.findByPk(idEquipment, { raw: true })

beforeEach(async () => {
    await system.tables.equipmentHistory.destroy({ where: {} })
    await system.tables.equipment.destroy({ where: {} })
    await system.tables.equipment.create({ idEquipment: 1, ...data() })
})

test('cadastra equipamento com o valor exato', async () => {
    assert.equal((await send('POST', '/addEquipment', data({ codProd: 200, value: 99999.99 }))).status, 201)

    const { body } = await send('GET', '/findAllEquipment')
    assert.strictEqual(body.find(item => item.codProd === 200).value, 99999.99)
})

test('não cadastra código repetido', async () => {
    assert.equal((await send('POST', '/addEquipment', data())).status, 400)
    assert.equal(await system.tables.equipment.count(), 1)
})

test('atualiza os dados do equipamento', async () => {
    assert.equal((await send('PUT', '/updateEquipment/1', data({ equipment: 'HP', value: 10.5 }))).status, 200)

    const saved = await find()
    assert.equal(saved.equipment, 'HP')
    assert.equal(Number(saved.value), 10.5)
})

test('transfere para outra filial, setor e usuário', async () => {
    const { status } = await send('PUT', '/transferEquipment/1', { idBranch: 2, idUser: 1, idSector: 3, idTypeEquipment: 2, idSituation: 1 })
    assert.equal(status, 200)

    const { idBranch, idUser, idSector, idTypeEquipment } = await find()
    assert.deepEqual({ idBranch, idUser, idSector, idTypeEquipment }, { idBranch: 2, idUser: 1, idSector: 3, idTypeEquipment: 2 })
})

test('a transferência grava quem passou a usar o equipamento no histórico', async () => {
    await send('PUT', '/transferEquipment/1', { idBranch: 1, idUser: 2, idSector: 2, idTypeEquipment: 2, idSituation: 1 })
    assert.equal(await system.tables.equipmentHistory.count(), 0)

    await send('PUT', '/transferEquipment/1', { idBranch: 2, idUser: 1, idSector: 3, idTypeEquipment: 2, idSituation: 1 })
    const [history, ...others] = await system.tables.equipmentHistory.findAll({ raw: true })
    assert.equal(others.length, 0)
    assert.deepEqual([history.idUser, history.idSector, history.idBranch, history.value], [1, 3, 2, 1234.56])
})

test('o histórico informa quando cada alteração foi feita, para os relatórios por mês', async () => {
    await send('PUT', '/transferEquipment/1', { idBranch: 2, idUser: 1, idSector: 3, idTypeEquipment: 2, idSituation: 1 })
    const { body: [history] } = await send('GET', '/findAllEquipmentHistory')
    assert.ok(Math.abs(new Date(history.createdAt) - Date.now()) < 60000)
})

test('se a transferência falhar, nem o equipamento nem o histórico mudam', async () => {
    assert.equal((await send('PUT', '/transferEquipment/1', { idBranch: 1, idUser: 9999, idSector: 2, idTypeEquipment: 1, idSituation: 1 })).status, 400)
    assert.equal((await find()).idUser, 2)
    assert.equal(await system.tables.equipmentHistory.count(), 0)
})

test('tela desatualizada não devolve o equipamento ao usuário antigo', async () => {
    // O banco guarda a hora em segundos, então o registro precisa ser mais antigo que a transferência
    await system.tables.equipment.sequelize.query("UPDATE Equipments SET updatedAt = '2026-01-01 10:00:00' WHERE idEquipment = 1")
    const { body: screen } = await send('GET', '/findEquipmentId/1')
    await send('PUT', '/transferEquipment/1', { idBranch: 1, idUser: 1, idSector: 1, idTypeEquipment: 1, idSituation: 1 })

    const { status, body } = await send('PUT', '/updateEquipment/1', data({ equipment: 'HP', updatedAt: screen.updatedAt }))
    assert.equal(status, 400)
    assert.match(body.errorMessage, /foi alterado/)
    assert.equal((await find()).idUser, 1)

    const { body: reloaded } = await send('GET', '/findEquipmentId/1')
    assert.equal((await send('PUT', '/updateEquipment/1', data({ equipment: 'HP', idUser: 1, idSector: 1, updatedAt: reloaded.updatedAt }))).status, 200)
})

test('não inativa usuário com equipamento em uso, mas aceita depois da devolução', async () => {
    const inactivate = () => send('PUT', '/inactivateUser/2', { deletionDate: '29/12/2026' })
    assert.match((await inactivate()).body.errorMessage, /o usuário tem 1 equipamento/)

    await send('PUT', '/returnEquipment/1', { returnDate: '2026-02-28', idSituation: 5 })
    assert.equal((await inactivate()).status, 200)
    await system.tables.user.update({ deletionDate: null }, { where: { idUser: 2 } })
})

test('equipamento ou usuário inexistente devolve erro sem derrubar o servidor', async () => {
    const answers = [
        await send('PUT', '/transferEquipment/9999', { idBranch: 1 }),
        await send('PUT', '/returnEquipment/9999', { returnDate: '2026-02-01', idSituation: 5 }),
        await send('PUT', '/inactivateUser/9999', { deletionDate: '01/01/2026' })
    ]
    for (const { status, body } of answers) {
        assert.equal(status, 400)
        assert.ok(body.errorMessage)
    }
    assert.equal((await send('GET', '/findAllEquipment')).status, 200)
})

test('devolve e reativa o equipamento', async () => {
    assert.equal((await send('PUT', '/returnEquipment/1', { returnDate: '2026-02-28', idSituation: 5 })).status, 200)
    let saved = await find()
    assert.equal(saved.idSituation, 5)
    assert.deepEqual([saved.idUser, saved.idSector], [null, null])
    assert.equal(new Date(saved.returnDate).toISOString().slice(0, 10), '2026-02-28')

    assert.equal((await send('PUT', '/reactivateEquipment/1', { entryDate: '2026-03-01', idBranch: 2, idSituation: 4 })).status, 200)
    saved = await find()
    assert.equal(saved.idSituation, 4)
    assert.equal(saved.returnDate, null)
    assert.deepEqual([saved.idUser, saved.idSector, saved.idBranch], [null, null, 2])
})

test('valor não aparece na lista, na busca nem por id para quem não tem a permissão', async () => {
    const read = async (route, token) => [(await system.request('GET', route, { token })).body].flat()

    for (const route of ['/findAllEquipment', '/findEquipment', '/findEquipmentId/1']) {
        const [item, ...others] = await read(route, common)
        assert.equal(item.idEquipment, 1, route)
        assert.equal(others.length, 0)
        assert.ok(!('value' in item), route)
        assert.equal((await read(route, admin))[0].value, 1234.56, route)
    }
})

test('edita equipamento sem código, mesmo quando existem outros sem código', async () => {
    await system.tables.equipment.create({ idEquipment: 2, ...data({ codProd: null }) })
    await system.tables.equipment.create({ idEquipment: 3, ...data({ codProd: null }) })
    assert.equal((await send('PUT', '/updateEquipment/2', data({ codProd: null, equipment: 'HP' }))).status, 200)
    assert.equal((await find(2)).equipment, 'HP')
    assert.equal((await find(3)).equipment, 'Dell')
})
