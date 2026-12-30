const { Op } = require('sequelize')
const EquipmentRental = require('../model/EquipmentRental')
const Branch = require('../model/Branch')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { defined } = require('./validation')
const { conditionDate } = require('../constant/conditionDate')
const { dateLocalTime, toDate } = require('../constant/localTime')
const { readXlsx } = require('../content/readFile/xlsx')
const { inspectXlsx } = require('../content/readFile/inspectXlsx')
const storage = require('../content/storageFile/storage')

const attributes = ['idEquipmentRental', 'codProd', 'proposal', 'description', 'init', 'finish', 'entry', 'output', 'value', 'initPeriod', 'finishPeriod']

const notOfType = (type, value, message) => {
    if (typeof value === type) {
        throw new Error(message)
    }
    return defined(value, message)
}

const validatePeriod = ({ idBranch, initPeriod, finishPeriod }) => ({
    idBranch: defined(idBranch, 'Invalid Branch id'),
    initPeriod: toDate(defined(initPeriod, 'Invalid initial Period')),
    finishPeriod: toDate(defined(finishPeriod, 'Invalid finish Period'))
})

// Cada linha da planilha: o código precisa ser número, proposta e descrição precisam ser texto
const validateRow = (row, period) => ({
    ...period,
    codProd: notOfType('string', row.codProd, 'Invalid product code'),
    proposal: notOfType('number', row.proposal, 'Invalid proposal'),
    description: notOfType('number', row.description, 'Invalid description'),
    init: toDate(row.init),
    finish: toDate(row.finish),
    entry: toDate(row.entry),
    output: toDate(row.output),
    value: defined(row.value, 'Invalid value'),
    releaseDate: dateLocalTime()
})

const describePeriod = async ({ idBranch, initPeriod, finishPeriod }) => {
    const branch = await Branch.findByPk(idBranch)
    const format = (date) => date.toLocaleDateString('pt-br', { timeZone: 'UTC' })
    return `${format(initPeriod)} à ${format(finishPeriod)} da ${branch.branch}`
}

const findAll = () => EquipmentRental.findAll({ attributes, include: { model: Branch, attributes: ['idBranch', 'branch'] } })

const findById = (idEquipmentRental) => findOrFail(EquipmentRental, idEquipmentRental, 'Equipment rental not found', { attributes })

const find = (filters) => EquipmentRental.findAll({
    where: {
        codProd: { [Op.like]: filters.codProd || '%' },
        [Op.and]: [
            conditionDate('init', filters.initI, filters.initF),
            conditionDate('finish', filters.finishI, filters.finishF),
            conditionDate('entry', filters.entryI, filters.entryF),
            conditionDate('output', filters.outputI, filters.outputF)
        ]
    },
    attributes
})

// Confere o período uma vez e grava tudo em um comando só: ou entram todas as linhas, ou nenhuma
const createAll = async (rows, data) => {
    if (rows.length === 0) {
        throw new Error('There is no data')
    }

    const period = validatePeriod(data)
    const values = rows.map(row => validateRow(row, period))

    if (await EquipmentRental.findOne({ where: period })) {
        throw new Error('This period already exists for this branch.')
    }

    await EquipmentRental.bulkCreate(values)
    return period
}

const simplify = (text) => text.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '')

// A planilha pode trazer "COQUEIRO" para a filial "Coqueiro-53". Só vale se houver uma única filial possível
const findBranchByTexts = (texts, branches) => {
    const names = branches.map(({ idBranch, branch }) => ({ idBranch, name: simplify(branch) }))

    const branchOf = (text) => {
        const value = simplify(text)
        const equal = names.find(({ name }) => name === value)
        if (equal) return equal.idBranch

        const similar = value.length < 4 ? [] : names.filter(({ name }) => name.startsWith(value) || (name.length >= 4 && value.startsWith(name)))
        return similar.length === 1 ? similar[0].idBranch : null
    }

    const found = new Set(texts.flat().map(branchOf).filter(Boolean))
    return found.size === 1 ? [...found][0] : null
}

// Lê a planilha escolhida, sem gravar nada, para a tela já preencher os campos
const inspectSpreadsheet = async (file) => {
    const data = file && inspectXlsx(file.buffer)
    if (!data) {
        throw new Error('Não foi possível reconhecer a tabela nessa planilha. Preencha os campos manualmente')
    }

    const { texts, ...fields } = data
    const branches = await Branch.findAll({ where: { deletionDate: null } })
    return { ...fields, idBranch: findBranchByTexts(texts, branches) }
}

const importSpreadsheet = async (data, idUser) => {
    try {
        const period = await createAll(await readXlsx(data), data)
        await logService.register({ action: 'Adicionado', description: `Importado a tabela do período: ${await describePeriod(period)}`, idUser })
    } finally {
        await storage.deleteFile().catch(error => console.error('Arquivo não removido:', error.message))
    }
}

const removePeriod = async (data, idUser) => {
    const period = validatePeriod(data)

    if (await EquipmentRental.destroy({ where: period }) === 0) {
        throw new Error('There is no data')
    }
    await logService.register({ action: 'Deletado', description: `Deletado a tabela do período: ${await describePeriod(period)}`, idUser })
}

module.exports = { findAll, findById, find, createAll, inspectSpreadsheet, importSpreadsheet, removePeriod }
