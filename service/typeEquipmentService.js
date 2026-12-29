const { Op } = require('sequelize')
const TypeEquipment = require('../model/TypeEquipment')
const Equipment = require('../constant/tbEquipment')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required } = require('./validation')

const NOT_FOUND = 'Type Equipment not found'
const attributes = ['idTypeEquipment', 'typeEquipment']

const validate = (data) => ({ typeEquipment: required(data.typeEquipment, 'Invalid type Equipment') })

const findAll = () => TypeEquipment.findAll({ attributes })

const findById = (idTypeEquipment) => findOrFail(TypeEquipment, idTypeEquipment, NOT_FOUND, { attributes })

const create = async (data, idUser) => {
    const values = validate(data)

    if (await TypeEquipment.findOne({ where: values })) {
        throw new Error('Exist already type Equipment')
    }

    await TypeEquipment.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionando Tipo de Equipamento ${values.typeEquipment}`, idUser })
}

const update = async (idTypeEquipment, data, idUser) => {
    const values = validate(data)

    if (await Equipment.findOne({ where: { idTypeEquipment } })) {
        throw new Error('Exist equipment registered in this type')
    }
    if (await TypeEquipment.findOne({ where: { ...values, idTypeEquipment: { [Op.ne]: idTypeEquipment } } })) {
        throw new Error(`Exist already type equipment registered: (${values.typeEquipment}) `)
    }

    const current = await findOrFail(TypeEquipment, idTypeEquipment, NOT_FOUND)
    await current.update(values)
    await logService.register({ action: 'Atualizado', description: `Atualizado Tipo de Equipamento ${values.typeEquipment}`, idUser })
}

const remove = async (idTypeEquipment, idUser) => {
    if (await Equipment.count({ where: { idTypeEquipment } }) > 0) {
        throw new Error('You cannot delete a type Equipment, as it is registered in the Equipment table')
    }

    const current = await findOrFail(TypeEquipment, idTypeEquipment, NOT_FOUND)
    await current.destroy()
    await logService.register({ action: 'Deletado', description: `Deletado Tipo de Equipamento ${current.typeEquipment}`, idUser })
}

module.exports = { findAll, findById, create, update, remove }
