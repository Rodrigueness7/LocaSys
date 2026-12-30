const environment = require('./environment')
const { cryptPassword } = require('../../constant/crypt')

const PASSWORD = 'Senha@123'

const tables = {
    get branch() { return require('../../model/Branch') },
    get sector() { return require('../../model/Sector') },
    get profile() { return require('../../model/Profile') },
    get permission() { return require('../../model/Permission') },
    get profilePermission() { return require('../../model/Profile_permission') },
    get user() { return require('../../model/User') },
    get userSector() { return require('../../model/Users_sectors') },
    get situation() { return require('../../model/Situation') },
    get supplier() { return require('../../model/Supplier') },
    get typeEquipment() { return require('../../model/TypeEquipment') },
    get equipment() { return require('../../model/Equipment') },
    get equipmentHistory() { return require('../../model/EquipmentHistory') },
    get equipmentRental() { return require('../../model/EquipmentRental') }
}

const seed = async () => {
    const { profile_permission } = require('../../config/profile_permission')
    const password = await cryptPassword(PASSWORD)

    await tables.branch.bulkCreate([
        { idBranch: 1, branch: 'Matriz', uniqueIdentifier: 1 },
        { idBranch: 2, branch: 'Filial 2', uniqueIdentifier: 2 }
    ])
    await tables.sector.bulkCreate([
        { idSector: 1, sector: 'TI', idBranch: 1 },
        { idSector: 2, sector: 'RH', idBranch: 1 },
        { idSector: 3, sector: 'TI', idBranch: 2 },
        { idSector: 4, sector: 'Vazio', idBranch: 1 }
    ])
    await tables.profile.bulkCreate(require('../../config/profile.json'))
    await tables.permission.bulkCreate(require('../../config/permission.json'))
    await tables.profilePermission.bulkCreate(profile_permission())
    await tables.situation.bulkCreate(require('../../config/situation.json'))
    await tables.user.bulkCreate([
        { idUser: 1, firstName: 'Admin', lastName: 'Teste', cpf: '00000000001', username: 'admin', password, email: 'admin@example.com', idProfile: 1 },
        { idUser: 2, firstName: 'Comum', lastName: 'Teste', cpf: '00000000002', username: 'comum', password, email: 'comum@example.com', idProfile: 2 },
        { idUser: 3, firstName: 'Inativo', lastName: 'Teste', cpf: '00000000003', username: 'inativo', password, email: 'inativo@example.com', idProfile: 2, deletionDate: new Date('2026-01-01') }
    ])
    await tables.userSector.bulkCreate([{ idUser: 1, idSector: 1 }, { idUser: 2, idSector: 2 }])
    await tables.supplier.create({ idSupplier: 1, supplier: 'Fornecedor', CNPJ: '00000000000001', address: 'Rua', zipCode: '00000000', state: 'SP', city: 'Cidade' })
    await tables.typeEquipment.bulkCreate([{ idTypeEquipment: 1, typeEquipment: 'Notebook' }, { idTypeEquipment: 2, typeEquipment: 'Monitor' }])
}

const start = async () => {
    await environment.recreateDatabase()
    environment.sequelizeCli('db:migrate')
    await seed()

    const app = require('../../app')
    const server = await new Promise(resolve => {
        const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
    })
    const url = `http://127.0.0.1:${server.address().port}`

    const request = async (method, path, { token, body } = {}) => {
        const isForm = body instanceof FormData
        const headers = {}
        if (token) headers.Authorization = token
        if (body && !isForm) headers['content-type'] = 'application/json'

        const response = await fetch(url + path, {
            method,
            headers,
            body: isForm ? body : body && JSON.stringify(body),
            signal: AbortSignal.timeout(10000)
        })
        return { status: response.status, body: await response.json() }
    }

    const login = async (username, password = PASSWORD) => (await request('POST', '/login', { body: { username, password } })).body.token

    const stop = async () => {
        await new Promise(resolve => {
            server.close(resolve)
            server.closeAllConnections()
        })
        // O sistema grava os logs sem esperar: dá tempo de terminarem antes de fechar o banco
        await new Promise(resolve => setTimeout(resolve, 200))
        await require('../../database/db').close()
        environment.removeWorkDirectory()
    }

    return { request, login, stop, tables, workDirectory: environment.workDirectory }
}

module.exports = { start, PASSWORD }
