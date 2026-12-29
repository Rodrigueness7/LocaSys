const { Op } = require('sequelize')
const Branch = require('../model/Branch')
const Sector = require('../model/Sector')
const Equipment = require('../constant/tbEquipment')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required, optional } = require('./validation')
const { toDateOnly } = require('../constant/localTime')

const NOT_FOUND = 'Branch not found'

const validate = (data) => ({
    branch: required(data.branch, 'Invalid branch'),
    headquarter: data.headquarter ?? null,
    CNPJ: optional(data.CNPJ),
    corporateName: optional(data.corporateName),
    uniqueIdentifier: required(data.uniqueIdentifier, 'Invalid unique identifier')
})

// Nome, identificador e CNPJ (quando informado) não podem se repetir
const findRepeated = ({ branch, uniqueIdentifier, CNPJ }, ignoredId = 0) => Branch.findAll({
    where: {
        idBranch: { [Op.ne]: ignoredId },
        [Op.or]: [{ branch }, { uniqueIdentifier }, ...(CNPJ ? [{ CNPJ }] : [])]
    }
})

const findAll = () => Branch.findAll({ where: { deletionDate: null } })

const findById = (idBranch) => findOrFail(Branch, idBranch, NOT_FOUND)

const create = async (data, idUser) => {
    const values = validate(data)

    if ((await findRepeated(values)).length > 0) {
        throw new Error('Branch already exist')
    }

    await Branch.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionado Filial ${values.branch}`, idUser })
}

const update = async (idBranch, data, idUser) => {
    const values = validate(data)
    const current = await findById(idBranch)

    if (current.branch !== values.branch && await Sector.findOne({ where: { idBranch } })) {
        throw new Error('You cannot change the branch name, as it is registered in the Sector table')
    }

    const repeated = await findRepeated(values, idBranch)
    if (repeated.length > 0) {
        throw new Error(`This branch is already registered: (${repeated.map(item => item.branch).join(', ')}) `)
    }

    await current.update(values)
    await logService.register({ action: 'Atualizado', description: `Atualizado Filial ${values.branch}`, idUser })
}

const inactivate = async (idBranch, deletionDate, idUser) => {
    if (await Equipment.count({ where: { idBranch } }) > 0) {
        throw new Error('You cannot delete a Filial, as it is registered in the Equipment table')
    }
    if (await Sector.count({ where: { idBranch } }) > 0) {
        throw new Error('You cannot delete a Filial, as it is registered in the Sector table')
    }

    const current = await findById(idBranch)
    await current.update({ deletionDate: toDateOnly(deletionDate) })
    await logService.register({ action: 'Deletado', description: `Deletado Filial ${current.branch}`, idUser })
}

module.exports = { findAll, findById, create, update, inactivate }
