const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { recreateDatabase, sequelizeCli, removeWorkDirectory } = require('../support/environment')

let db
const query = (sql) => db.query(sql, { type: db.QueryTypes.SELECT })
const sectors = () => query('SELECT idUser, idSector FROM users_sectors ORDER BY idUser, idSector')
const allowed = async (idProfile) => (await query(`
    SELECT p.permission FROM Profile_permissions pp JOIN Permissions p ON p.idPermission = pp.idPermission
    WHERE p.section = 'users_sectors' AND pp.allow = 1 AND pp.idProfile = ${idProfile} ORDER BY p.permission
`)).map(item => item.permission)

before(async () => {
    await recreateDatabase()
    // Banco como era antes de existir mais de um setor por usuário
    sequelizeCli('db:migrate', '--to', '20260203183342-change-column-idUser-in-equipmentHistory.js')
    db = require('../../database/db')

    await db.query(`INSERT INTO Branches (idBranch, branch, uniqueIdentifier, createdAt, updatedAt) VALUES (1, 'Matriz', 1, NOW(), NOW())`)
    await db.query(`INSERT INTO Sectors (idSector, sector, idBranch, createdAt, updatedAt) VALUES (1, 'TI', 1, NOW(), NOW()), (2, 'RH', 1, NOW(), NOW())`)
    await db.query(`INSERT INTO Profiles (idProfile, profile, createdAt, updatedAt) VALUES (1, 'Administrador', NOW(), NOW()), (2, 'Usuario', NOW(), NOW())`)
    await db.query(`INSERT INTO Permissions (idPermission, permission, section, createdAt, updatedAt) VALUES (10, 'Ler', 'user', NOW(), NOW()), (11, 'Adicionar', 'user', NOW(), NOW()), (12, 'Atualizar', 'user', NOW(), NOW())`)
    await db.query(`INSERT INTO Profile_permissions (idProfile, idPermission, allow, createdAt, updatedAt) VALUES (1, 10, 1, NOW(), NOW()), (1, 11, 1, NOW(), NOW()), (1, 12, 1, NOW(), NOW()), (2, 10, 1, NOW(), NOW()), (2, 11, 0, NOW(), NOW()), (2, 12, 0, NOW(), NOW())`)
    await db.query(`INSERT INTO Users (idUser, firstName, lastName, username, idSector, idProfile, createdAt, updatedAt) VALUES (1, 'A', 'A', 'a', 1, 1, NOW(), NOW()), (2, 'B', 'B', 'b', 2, 2, NOW(), NOW())`)
})
after(async () => {
    await db?.close()
    removeWorkDirectory()
})

test('atualizar o banco mantém o setor de cada usuário', async () => {
    sequelizeCli('db:migrate')

    assert.deepEqual(await sectors(), [{ idUser: 1, idSector: 1 }, { idUser: 2, idSector: 2 }])
    assert.equal((await query(`SHOW COLUMNS FROM Users LIKE 'idSector'`)).length, 0)
})

test('perfis existentes recebem acesso equivalente ao que já tinham em usuários', async () => {
    assert.deepEqual(await allowed(1), ['Adicionar', 'Atualizar', 'Deletar', 'Ler'])
    assert.deepEqual(await allowed(2), ['Ler'])
})

test('desfazer e refazer a migração não perde nem duplica setores', async () => {
    sequelizeCli('db:migrate:undo:all', '--to', '20260917144604-remove-idSector-in-Users.js')
    assert.deepEqual(await query('SELECT idUser, idSector FROM Users ORDER BY idUser'), [{ idUser: 1, idSector: 1 }, { idUser: 2, idSector: 2 }])

    sequelizeCli('db:migrate')
    assert.deepEqual(await sectors(), [{ idUser: 1, idSector: 1 }, { idUser: 2, idSector: 2 }])
})
