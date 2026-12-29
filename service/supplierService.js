const { Op } = require('sequelize')
const Supplier = require('../model/Supplier')
const Contact = require('../constant/tbContact')
const Equipment = require('../constant/tbEquipment')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required, optional, optionalEmail } = require('./validation')
const { toDateOnly } = require('../constant/localTime')

const NOT_FOUND = 'Supplier not found'

const validate = (data) => ({
    supplier: required(data.supplier, 'Invalid supplier'),
    email: optionalEmail(data.email),
    contact: optional(data.contact),
    telephone: optional(data.telephone),
    CNPJ: required(data.CNPJ, 'Invalid CNPJ'),
    address: optional(data.address),
    zipCode: required(data.zipCode, 'Invalid zip Code'),
    state: required(data.state, 'Invalid state'),
    city: required(data.city, 'Invalid city')
})

const findAll = () => Supplier.findAll({ where: { deletionDate: null } })

const findById = (idSupplier) => findOrFail(Supplier, idSupplier, NOT_FOUND)

const create = async (data, idUser) => {
    const values = validate(data)

    if (await Supplier.findOne({ where: { [Op.or]: [{ supplier: values.supplier }, { CNPJ: values.CNPJ }] } })) {
        throw new Error('Exist already supplier')
    }

    await Supplier.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionado Fornecedor ${values.supplier}`, idUser })
}

// Devolve se o fornecedor já está em uso, para a tela avisar o que não foi alterado
const update = async (idSupplier, data, idUser) => {
    const values = validate(data)

    const repeated = await Supplier.findOne({ where: { CNPJ: values.CNPJ, idSupplier: { [Op.ne]: idSupplier } } })
    if (repeated) {
        throw new Error(`Exist already supplier registered: (${repeated.supplier}) `)
    }

    const current = await findById(idSupplier)
    const hasEquipment = Boolean(await Equipment.findOne({ where: { idSupplier } }))
    const hasContact = Boolean(await Contact.findOne({ where: { idSupplier } }))

    await current.update({ ...values, CNPJ: hasEquipment ? current.CNPJ : values.CNPJ })
    await logService.register({ action: 'Atualizado', description: `Atualizado Fornecedor ${values.supplier}`, idUser })

    return { inUse: hasEquipment || hasContact }
}

const inactivate = async (idSupplier, deletionDate, idUser) => {
    if (await Contact.count({ where: { idSupplier } }) > 0) {
        throw new Error('You cannot delete a Supplier, as it is registered in the Contact table')
    }
    if (await Equipment.count({ where: { idSupplier } }) > 0) {
        throw new Error('You cannot delete a Supplier, as it is registered in the Equipment table')
    }

    const current = await findById(idSupplier)
    await current.update({ deletionDate: toDateOnly(deletionDate) })
    await logService.register({ action: 'Deletado', description: `Deletado Fornecedor ${current.supplier}`, idUser })
}

module.exports = { findAll, findById, create, update, inactivate }
