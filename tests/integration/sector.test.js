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

const send = (method, route, body, token = admin) => system.request(method, route, { token, body })
const find = (idSector) => system.tables.sector.findByPk(idSector, { raw: true })
const lastLog = async () => (await send('GET', '/findAllLog')).body.at(-1)

beforeEach(async () => {
    await system.tables.sector.destroy({ where: { idSector: [10, 11] } })
    await system.tables.sector.create({ idSector: 10, sector: 'Livre', idBranch: 1 })
})

test('lista os setores ativos com a filial', async () => {
    await system.tables.sector.create({ idSector: 11, sector: 'Antigo', idBranch: 1, deletionDate: new Date() })
    const { status, body } = await send('GET', '/findAllSector', undefined, common)

    assert.equal(status, 200)
    assert.deepEqual(body.find(item => item.idSector === 10), {
        idSector: 10, sector: 'Livre', deletionDate: null, Branch: { idBranch: 1, uniqueIdentifier: 1, branch: 'Matriz' }
    })
    assert.equal(body.some(item => item.idSector === 11), false)
})

test('busca um setor pelo id e devolve erro se não existir', async () => {
    const { status, body } = await send('GET', '/findSector/10')
    assert.equal(status, 200)
    assert.deepEqual(body, { idSector: 10, sector: 'Livre', Branch: { idBranch: 1, uniqueIdentifier: 1, branch: 'Matriz' } })

    const missing = await send('GET', '/findSector/9999')
    assert.equal(missing.status, 400)
    assert.ok(missing.body.errorMessage)
})

test('cadastra, registra no log e recusa nome repetido só na mesma filial', async () => {
    const created = await send('POST', '/addSector', { idBranch: 1, sector: 'Compras' })
    assert.deepEqual(created, { status: 201, body: { successMessage: 'Add successfully' } })

    const { action, description, User } = await lastLog()
    assert.deepEqual({ action, description, User }, { action: 'Adicionado', description: 'Adicionado Setor Compras', User: { username: 'admin' } })

    assert.deepEqual(await send('POST', '/addSector', { idBranch: 1, sector: 'Compras' }), { status: 400, body: { errorMessage: 'Sector already exist' } })
    assert.equal((await send('POST', '/addSector', { idBranch: 2, sector: 'Compras' })).status, 201)
})

test('recusa cadastro sem nome ou sem filial', async () => {
    assert.deepEqual((await send('POST', '/addSector', { idBranch: 1, sector: '' })).body, { errorMessage: 'Invalid sector' })
    assert.deepEqual((await send('POST', '/addSector', { sector: 'Novo' })).body, { errorMessage: 'Invalid Branch id' })
})

test('atualiza nome e filial com os dados que a tela envia', async () => {
    const answer = await send('PUT', '/updateSector/10', { sector: 'Renomeado', idBranch: 2, uniqueIdentifier: 2 })
    assert.deepEqual(answer, { status: 200, body: { successMessage: 'Update successfully' } })

    const saved = await find(10)
    assert.deepEqual([saved.sector, saved.idBranch], ['Renomeado', 2])
    assert.equal((await lastLog()).description, 'Atualizado Setor Renomeado')
})

test('não atualiza para um nome que a filial já tem', async () => {
    const { status, body } = await send('PUT', '/updateSector/10', { sector: 'TI', idBranch: 1, uniqueIdentifier: 1 })
    assert.equal(status, 400)
    assert.match(body.errorMessage, /Exist already sector registered: \(TI\)/)
    assert.equal((await find(10)).sector, 'Livre')
})

test('não atualiza nem inativa setor com equipamento', async () => {
    await system.tables.equipment.create({ idEquipment: 1, codProd: 1, equipment: 'Dell', idTypeEquipment: 1, value: 1, idBranch: 1, idSector: 10, idSupplier: 1, entryDate: '2026-01-01', idSituation: 1 })
    const updated = await send('PUT', '/updateSector/10', { sector: 'Novo', idBranch: 1, uniqueIdentifier: 1 })
    const inactivated = await send('PUT', '/inactivateSector/10', { deletionDate: '29/12/2026' })
    await system.tables.equipment.destroy({ where: { idEquipment: 1 } })

    assert.deepEqual(updated, { status: 400, body: { errorMessage: 'Exist equipments in the sectors' } })
    assert.deepEqual(inactivated, { status: 400, body: { errorMessage: 'You cannot delete a Sector, as it is registered in the Equipment table' } })
})

test('inativa com a data enviada pela tela', async () => {
    const answer = await send('PUT', '/inactivateSector/10', { deletionDate: '29/12/2026' })
    assert.deepEqual(answer, { status: 200, body: { successMessage: 'Successfully inactivated' } })
    assert.equal(new Date((await find(10)).deletionDate).toISOString().slice(0, 10), '2026-12-29')
    assert.equal((await lastLog()).description, 'Deletado Setor Livre')
})

test('setor inexistente devolve erro ao atualizar e inativar', async () => {
    assert.equal((await send('PUT', '/updateSector/9999', { sector: 'Nada', idBranch: 1, uniqueIdentifier: 1 })).status, 400)
    assert.equal((await send('PUT', '/inactivateSector/9999', { deletionDate: '29/12/2026' })).status, 400)
})

test('sem token ou sem permissão não altera setores', async () => {
    assert.ok([401, 403].includes((await system.request('POST', '/addSector', { body: { idBranch: 1, sector: 'X' } })).status))
    assert.equal((await send('PUT', '/updateSector/10', { sector: 'X', idBranch: 1 }, common)).status, 403)
    assert.equal((await find(10)).sector, 'Livre')
})
