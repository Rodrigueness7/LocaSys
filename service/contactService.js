const { Op } = require('sequelize')
const Contact = require('../model/Contact')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required, optional, optionalEmail } = require('./validation')
const { toDateOnly } = require('../constant/localTime')

const NOT_FOUND = 'Contact not found'

const validate = (data) => ({
    contact: required(data.contact, 'Invalid contact'),
    email: optionalEmail(data.email),
    telephone: optional(data.telephone),
    cellPhone: optional(data.cellPhone),
    address: optional(data.address),
    number: optional(data.number),
    zipCode: optional(data.zipCode),
    state: optional(data.state),
    county: optional(data.county),
    district: optional(data.district),
    idSupplier: required(data.idSupplier, 'Invalid Supplier id')
})

// Contatos sem e-mail não contam como repetidos entre si
const findRepeated = ({ contact, email }, ignoredId = 0) => Contact.findAll({
    where: {
        idContact: { [Op.ne]: ignoredId },
        [Op.or]: [{ contact }, ...(email ? [{ email }] : [])]
    }
})

const findAll = () => Contact.findAll({ where: { deletionDate: null } })

const findById = (idContact) => findOrFail(Contact, idContact, NOT_FOUND)

const create = async (data, idUser) => {
    const values = validate(data)

    if ((await findRepeated(values)).length > 0) {
        throw new Error('exist already contact')
    }

    await Contact.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionado contato ${values.contact}`, idUser })
}

const update = async (idContact, data, idUser) => {
    const values = validate(data)

    const repeated = await findRepeated(values, idContact)
    if (repeated.length > 0) {
        throw new Error(`Exist already contact registered: (${repeated.map(item => item.contact).join(', ')}) `)
    }

    const current = await findById(idContact)
    await current.update(values)
    await logService.register({ action: 'Atualizada', description: `Atualizado contato ${values.contact}`, idUser })
}

const inactivate = async (idContact, deletionDate, idUser) => {
    const current = await findById(idContact)
    await current.update({ deletionDate: toDateOnly(deletionDate) })
    await logService.register({ action: 'Deletado', description: `Deletado contato ${current.contact}`, idUser })
}

module.exports = { findAll, findById, create, update, inactivate }
