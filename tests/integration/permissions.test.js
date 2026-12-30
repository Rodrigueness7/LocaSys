const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { start } = require('../support/system')

let system, admin, common
before(async () => {
    system = await start()
    admin = await system.login('admin')
    common = await system.login('comum')
})
after(() => system?.stop())

const file = () => {
    const form = new FormData()
    form.append('file', new Blob(['conteudo']), 'arquivo.xlsx')
    return form
}
const uploads = () => {
    const directory = path.join(system.workDirectory, 'uploads')
    return fs.existsSync(directory) ? fs.readdirSync(directory) : []
}

test('usuário comum lê o que a tela de equipamentos precisa', async () => {
    for (const route of ['Equipment', 'User', 'User_sector', 'Sector', 'Branch', 'Supplier', 'TypeEquipment', 'Situation']) {
        const { status } = await system.request('GET', `/findAll${route}`, { token: common })
        assert.equal(status, 200, route)
    }
})

test('usuário comum não acessa o que o perfil não permite', async () => {
    const blocked = [
        ['GET', '/findAllLog'],
        ['GET', '/findAllProfile'],
        ['GET', '/findAllEquipmentRental'],
        ['POST', '/addSector', { sector: 'Novo', idBranch: 1 }],
        ['POST', '/addUser_sector', { idUser: 2, idSector: 1 }],
        ['PUT', '/transferEquipment/1', { idBranch: 1 }],
        ['PUT', '/inactivateUser/1', { deletionDate: '01/01/2026' }],
        ['POST', '/inspectEquipmentRental'],
        ['DELETE', '/deleteFile']
    ]

    for (const [method, route, body] of blocked) {
        const { status } = await system.request(method, route, { token: common, body })
        assert.equal(status, 403, `${method} ${route}`)
    }
    assert.equal(await system.tables.sector.count({ where: { sector: 'Novo' } }), 0)
})

test('usuário comum não consegue virar administrador', async () => {
    const { status } = await system.request('PUT', '/updateUser/2', {
        token: common,
        body: { firstName: 'Comum', lastName: 'Teste', cpf: '00000000002', username: 'comum', idProfile: 1 }
    })
    assert.equal(status, 403)
    assert.equal((await system.tables.user.findByPk(2)).idProfile, 2)
})

test('perfil sem o registro da permissão também é bloqueado', async () => {
    await system.tables.profile.create({ idProfile: 9, profile: 'Sem permissões' })
    await system.tables.user.update({ idProfile: 9 }, { where: { idUser: 2 } })
    const token = await system.login('comum')
    await system.tables.user.update({ idProfile: 2 }, { where: { idUser: 2 } })

    for (const route of ['/findAllEquipment', '/findAllUser', '/findIdUser/1']) {
        assert.equal((await system.request('GET', route, { token })).status, 403, route)
    }
})

test('upload só grava o arquivo depois de conferir login e permissão', async () => {
    assert.equal((await system.request('POST', '/uploadFile', { body: file() })).status, 401)
    assert.equal((await system.request('POST', '/uploadFile', { token: common, body: file() })).status, 403)
    assert.equal(uploads().length, 0)

    assert.equal((await system.request('POST', '/uploadFile', { token: admin, body: file() })).status, 200)
    assert.equal(uploads().length, 1)
})

test('excluir arquivos funciona com e sem a pasta de uploads', async () => {
    assert.equal((await system.request('DELETE', '/deleteFile', { token: admin })).status, 200)
    assert.equal(uploads().length, 0)

    fs.rmSync(path.join(system.workDirectory, 'uploads'), { recursive: true, force: true })
    assert.equal((await system.request('DELETE', '/deleteFile', { token: admin })).status, 200)
})

test('exportação ignora o caminho enviado na requisição', async () => {
    const outside = path.join(system.workDirectory, 'fora')
    const { status } = await system.request('POST', '/exportFileXlsx', { token: admin, body: { address: outside } })

    assert.equal(status, 200)
    assert.ok(fs.existsSync(path.join(process.env.EXPORT_DIR, 'equipment.xlsx')))
    assert.deepEqual(fs.readdirSync(system.workDirectory).filter(name => name.startsWith('fora')), [])
})

test('cada relatório em PDF é gerado por completo, não só o primeiro', async () => {
    await system.tables.equipment.create({ idEquipment: 1, codProd: 1, equipment: 'Dell', idTypeEquipment: 1, value: 1, idBranch: 1, idUser: 1, idSupplier: 1, entryDate: '2026-01-01', idSituation: 1 })

    for (const attempt of [1, 2]) {
        assert.equal((await system.request('POST', '/exportFilePdf', { token: admin, body: {} })).status, 200)
        const content = fs.readFileSync(path.join(process.env.EXPORT_DIR, 'equipment.pdf'), 'latin1')
        assert.ok(content.startsWith('%PDF') && content.trimEnd().endsWith('%%EOF'), `tentativa ${attempt}`)
    }
})
