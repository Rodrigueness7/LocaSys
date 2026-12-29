const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const xlsx = require('xlsx')
require('../support/unit')
const { Op } = require('sequelize')
const { changeKeyObejct } = require('../../constant/changeKeyObejct')
const { conditionDate } = require('../../constant/conditionDate')
const { initConv, finishConv } = require('../../constant/localTime')
const { profile_permission } = require('../../config/profile_permission')
const permissions = require('../../config/permission.json')
const { exportPath } = require('../../content/export/exportPath')
const { readXlsx } = require('../../content/readFile/xlsx')

const previousDirectory = process.cwd()
let directory
before(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'locasys-unit-'))
    process.chdir(directory)
})
after(() => {
    process.chdir(previousDirectory)
    fs.rmSync(directory, { recursive: true, force: true })
})

test('troca o nome de uma chave mantendo o valor', () => {
    const item = { Valor: 10, outro: 1 }
    changeKeyObejct(item, 'value', 'Valor')
    assert.deepEqual(item, { value: 10, outro: 1 })
})

test('filtro de datas inclui o dia final inteiro', () => {
    const { entryDate } = conditionDate('entryDate', '01/01/2026', '31/01/2026')
    assert.equal(entryDate[Op.gte], '2026-01-01T00:00:00.000Z')
    assert.equal(entryDate[Op.lte], '2026-01-31T23:59:59.000Z')
    assert.equal(finishConv('31/01/2026'), '2026-01-31T23:59:59.000Z')
    assert.equal(initConv('01/01/2026').toISOString(), '2026-01-01T00:00:00.000Z')
})

test('administrador recebe todas as permissões iniciais e o usuário só as de leitura', () => {
    const initial = profile_permission()
    const allowed = (idProfile) => initial.filter(item => item.idProfile === idProfile && item.allow).map(item => item.idPermission)
    const reading = permissions.filter(item => item.permission === 'Ler').map(item => item.idPermission)

    assert.equal(initial.length, permissions.length * 2)
    assert.deepEqual(allowed(1), permissions.map(item => item.idPermission))
    assert.ok(allowed(2).every(idPermission => reading.includes(idPermission)))
})

test('o perfil Usuario pode ler tudo que a tela de equipamentos precisa', () => {
    const allowed = profile_permission().filter(item => item.idProfile === 2 && item.allow).map(item => item.idPermission)
    for (const section of ['equipment', 'user', 'users_sectors', 'sector', 'branch', 'supplier', 'typeEquipment', 'situation']) {
        const { idPermission } = permissions.find(item => item.section === section && item.permission === 'Ler')
        assert.ok(allowed.includes(idPermission), section)
    }
})

test('exportação usa sempre a pasta configurada e cria se não existir', async () => {
    process.env.EXPORT_DIR = path.join(directory, 'exports')
    assert.equal(await exportPath('equipment.pdf'), path.join(directory, 'exports', 'equipment.pdf'))
    assert.ok(fs.existsSync(process.env.EXPORT_DIR))
})

test('lê a planilha, renomeia as colunas e descarta datas inválidas', async () => {
    const sheet = xlsx.utils.json_to_sheet([
        { 'Nº K&M': 100, 'Proposta': 'P', 'Descrição': 'Notebook', 'Início': '01/01/2026', 'Fim': '45/01/2026', 'Entrada': '', 'Saída': 'texto', 'Valor': 1234.56 }
    ])
    const book = xlsx.utils.book_new()
    xlsx.utils.book_append_sheet(book, sheet, 'Dados')
    fs.mkdirSync('uploads')
    xlsx.writeFile(book, path.join('uploads', 'planilha.xlsx'))

    const [item, ...others] = await readXlsx({ cell1: 'A1', cell2: 'H2', idBranch: 1, initPeriod: '2026-01-01', finishPeriod: '2026-01-31' })
    assert.equal(others.length, 0)
    assert.equal(item.codProd, 100)
    assert.equal(item.description, 'Notebook')
    assert.equal(item.value, 1234.56)
    assert.equal(item.idBranch, 1)
    assert.deepEqual([item.init, item.finish, item.entry, item.output], ['01/01/2026', null, null, null])
})
