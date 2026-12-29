const { Op } = require('sequelize')
const Equipment = require('../model/Equipment')
const Branch = require('../model/Branch')
const Sector = require('../model/Sector')
const Situation = require('../model/Situation')
const Supplier = require('../model/Supplier')
const TypeEquipment = require('../model/TypeEquipment')
const User = require('../model/User')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required, optional } = require('./validation')
const { toDateOnly } = require('../constant/localTime')
const { EQUIPMENT_VALUE } = require('../constant/permissionIds')
const { exportPath } = require('../content/export/exportPath')
const { fileXlsx } = require('../content/export/fileXlsx')
const { equipmentReport } = require('../content/export/reports/equipmentReport')

const NOT_FOUND = 'Equipment not found'
const attributes = ['idEquipment', 'codProd', 'equipment', 'value', 'entryDate', 'returnDate']

const withNames = [
    { model: User, attributes: ['idUser', 'username'] },
    { model: Branch, attributes: ['idBranch', 'branch'] },
    { model: Sector, attributes: ['idSector', 'sector'] },
    { model: Supplier, attributes: ['idSupplier', 'supplier'] },
    { model: TypeEquipment, attributes: ['idTypeEquipment', 'typeEquipment'] }
]
const complete = {
    attributes: ['idEquipment', 'codProd', 'equipment', 'value', 'entryDate', 'dtSituation', 'returnDate', 'deletedAt'],
    include: [...withNames, { model: Situation, attributes: ['idSituation', 'situation'] }]
}

const canUseValue = (currentUser) => currentUser.permission.includes(EQUIPMENT_VALUE)
const now = () => new Date().toISOString()

const validateValue = (value) => {
    if (value == null || value === '') {
        throw new Error('Invalid value')
    }
    return value
}

// O código pode ser nulo (equipamento sem código), mas não vazio nem zero
const validateCode = (codProd) => {
    if (codProd === '' || codProd == 0) {
        throw new Error('invalid product code ')
    }
    return codProd ?? null
}

const validate = (data, currentUser) => ({
    codProd: validateCode(data.codProd),
    equipment: required(data.equipment, 'Invalid Equipment'),
    idTypeEquipment: required(data.idTypeEquipment, 'invalid equipment type id'),
    idUser: optional(data.idUser),
    value: canUseValue(currentUser) ? validateValue(data.value) : 0,
    idBranch: required(data.idBranch, 'Invalid Branch id'),
    idSector: optional(data.idSector),
    idSupplier: required(data.idSupplier, 'Invalid Supplier id'),
    entryDate: toDateOnly(required(data.entryDate, 'Invalid entry Date')),
    idSituation: optional(data.idSituation),
    dtSituation: now(),
    returnDate: data.returnDate ? toDateOnly(data.returnDate) : null,
    deletedAt: optional(data.deletedAt)
})

// Vários equipamentos podem ficar sem código, então só há repetição quando existe um código
const findRepeated = async (codProd, ignoredId = 0) => codProd === null
    ? null
    : Equipment.findOne({ where: { codProd, idEquipment: { [Op.ne]: ignoredId } } })

const change = async (idEquipment, values, action, idUser) => {
    const current = await findOrFail(Equipment, idEquipment, NOT_FOUND)
    await current.update(values)
    await logService.register({ action, description: `${action} Código ${current.codProd}`, idUser })
}

const hideValue = (item, currentUser) => {
    if (canUseValue(currentUser)) return item

    const { value, ...visible } = item.get()
    return visible
}

const findAll = async (currentUser) =>
    (await Equipment.findAll(complete)).map(item => hideValue(item, currentUser))

const findById = async (idEquipment, currentUser) =>
    hideValue(await findOrFail(Equipment, idEquipment, NOT_FOUND, complete), currentUser)

const matching = (filters) => Object.fromEntries(
    ['codProd', 'equipment', 'idTypeEquipment', 'idUser', 'idBranch'].map(field => [field, { [Op.like]: filters[field] || '%' }])
)

const find = async (filters, currentUser) => {
    const equipments = await Equipment.findAll({
        where: { returnDate: null, ...matching(filters) },
        attributes: [...attributes, 'deletedAt'],
        include: withNames
    })
    return equipments.map(item => hideValue(item, currentUser))
}

const create = async (data, currentUser) => {
    const values = validate(data, currentUser)

    if (await findRepeated(values.codProd)) {
        throw new Error('Exist already equipment')
    }

    await Equipment.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionado Código ${values.codProd}`, idUser: currentUser.idUser })
}

const update = async (idEquipment, data, currentUser) => {
    const { value, ...values } = validate(data, currentUser)

    if (await findRepeated(values.codProd, idEquipment)) {
        throw new Error(`Exist already equipment registered: (${values.codProd}) `)
    }

    await change(idEquipment, canUseValue(currentUser) ? { ...values, value } : values, 'Atualizado', currentUser.idUser)
}

const transfer = (idEquipment, { idBranch, idUser, idSector, idTypeEquipment, idSituation }, currentUser) =>
    change(idEquipment, { idBranch, idUser, idSector, idTypeEquipment, idSituation }, 'Transferido', currentUser.idUser)

const giveBack = (idEquipment, { returnDate, idSituation }, currentUser) => change(idEquipment, {
    returnDate: returnDate == null ? null : toDateOnly(returnDate),
    idSituation,
    dtSituation: now()
}, 'Devolvido', currentUser.idUser)

const reactivate = (idEquipment, { entryDate, idSituation }, currentUser) => change(idEquipment, {
    returnDate: null,
    entryDate: toDateOnly(entryDate),
    idSituation,
    dtSituation: now()
}, 'Reativado', currentUser.idUser)

const remove = (idEquipment, { deletedAt }, currentUser) =>
    change(idEquipment, { deletedAt }, 'Deletado', currentUser.idUser)

const exportXlsx = async () => {
    const equipments = await Equipment.findAll({
        attributes,
        include: { model: TypeEquipment, attributes: ['idTypeEquipment', 'typeEquipment'] }
    })
    fileXlsx(equipments.map(item => item.get()), await exportPath('equipment.xlsx'))
}

const exportPdf = async (filters) => {
    const equipments = await Equipment.findAll({ where: matching(filters), attributes, include: withNames })

    if (equipments.length === 0) {
        throw new Error('There is no data')
    }
    await equipmentReport(equipments.map(item => item.get()), await exportPath('equipment.pdf'))
}

module.exports = { findAll, findById, find, create, update, transfer, giveBack, reactivate, remove, exportXlsx, exportPdf }
