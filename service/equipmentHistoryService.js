const { Op } = require('sequelize')
const EquipmentHistory = require('../model/EquipmentHistory')
const Equipment = require('../model/Equipment')
const User = require('../model/User')
const Sector = require('../model/Sector')
const Branch = require('../model/Branch')
const { findOrFail } = require('./findOrFail')
const { defined, optional } = require('./validation')
const { conditionDate } = require('../constant/conditionDate')
const { toDate } = require('../constant/localTime')

const NOT_FOUND = 'Equipment history not found'
const attributes = ['idEquipmentHistory', 'reason', 'entryDate', 'returnDate']
const withPlace = [
    { model: User, attributes: ['username'] },
    { model: Sector, attributes: ['sector'] },
    { model: Branch, attributes: ['idBranch', 'branch', 'headquarter'] }
]
const complete = {
    attributes: [...attributes, 'value'],
    include: [{ model: Equipment, attributes: ['idEquipment', 'codProd', 'equipment'] }, ...withPlace]
}

const validate = (data) => ({
    idEquipment: defined(data.idEquipment, 'Invalid Equipment id'),
    reason: data.reason ?? null,
    idUser: optional(data.idUser),
    idSector: optional(data.idSector),
    idBranch: defined(data.idBranch, 'Invalid Branch id'),
    value: defined(data.value, 'Invalid value'),
    entryDate: toDate(data.entryDate),
    returnDate: toDate(data.returnDate)
})

const findAll = () => EquipmentHistory.findAll(complete)

const findById = (idEquipmentHistory) => findOrFail(EquipmentHistory, idEquipmentHistory, NOT_FOUND, complete)

const find = (filters) => EquipmentHistory.findAll({
    where: {
        [Op.and]: [
            conditionDate('returnDate', filters.returnDateInit, filters.returnDateFinish),
            conditionDate('entryDate', filters.entryDateInit, filters.entryDateFinish)
        ]
    },
    attributes,
    include: [
        { model: Equipment, attributes: ['idEquipment', 'codProd'], where: { codProd: { [Op.like]: filters.codProd || '%' } } },
        ...withPlace
    ]
})

const create = async (data) => {
    await EquipmentHistory.create(validate(data))
}

const update = async (idEquipmentHistory, data) => {
    const values = validate(data)
    const current = await findOrFail(EquipmentHistory, idEquipmentHistory, NOT_FOUND)
    await current.update(values)
}

module.exports = { findAll, findById, find, create, update }
