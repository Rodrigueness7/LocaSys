const { Op } = require('sequelize')
const Sector = require('../model/Sector')
const Branch = require('../model/Branch')
const Equipment = require('../model/Equipment')
const UserSector = require('../model/Users_sectors')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required, defined } = require('./validation')
const { toDateOnly } = require('../constant/localTime')

const withBranch = { model: Branch, attributes: ['idBranch', 'uniqueIdentifier', 'branch'] }

const NOT_FOUND = 'Sector not found'

const validate = (data) => ({
    sector: required(data.sector, 'Invalid sector'),
    idBranch: defined(data.idBranch, 'Invalid Branch id')
})

const findAll = () => Sector.findAll({
    attributes: ['idSector', 'sector', 'deletionDate'],
    include: withBranch,
    where: { deletionDate: null }
})

const findById = (idSector) => findOrFail(Sector, idSector, NOT_FOUND, { attributes: ['idSector', 'sector'], include: withBranch })

const create = async (data, idUser) => {
    const values = validate(data)

    if (await Sector.findOne({ where: values })) {
        throw new Error('Sector already exist')
    }

    await Sector.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionado Setor ${values.sector}`, idUser })
}

const update = async (idSector, data, idUser) => {
    const values = validate(data)

    if (await Equipment.findOne({ where: { idSector } })) {
        throw new Error('Exist equipments in the sectors')
    }

    const repeated = await Sector.findOne({ where: { ...values, idSector: { [Op.ne]: idSector } } })
    if (repeated) {
        throw new Error(`Exist already sector registered: (${repeated.sector}) `)
    }

    const current = await findOrFail(Sector, idSector, NOT_FOUND)
    await current.update(values)
    await logService.register({ action: 'Atualizado', description: `Atualizado Setor ${values.sector}`, idUser })
}

const inactivate = async (idSector, deletionDate, idUser) => {
    if (await Equipment.count({ where: { idSector } }) > 0) {
        throw new Error('You cannot delete a Sector, as it is registered in the Equipment table')
    }
    if (await UserSector.count({ where: { idSector } }) > 0) {
        throw new Error('You cannot delete a Sector, as it is registered in the User table')
    }

    const current = await findOrFail(Sector, idSector, NOT_FOUND)
    await current.update({ deletionDate: toDateOnly(deletionDate) })
    await logService.register({ action: 'Deletado', description: `Deletado Setor ${current.sector}`, idUser })
}

module.exports = { findAll, findById, create, update, inactivate }
