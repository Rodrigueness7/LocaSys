const { Op } = require('sequelize')
const Permission = require('../model/Permission')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required } = require('./validation')

const NOT_FOUND = 'Permission not found'

// A mesma ação (Ler, Adicionar...) existe em várias seções, então a repetição considera as duas
const validate = (data) => ({
    permission: required(data.permission, 'Invalid permission'),
    section: required(data.section, 'Invalid section')
})

const findAll = () => Permission.findAll()

const findById = (idPermission) => findOrFail(Permission, idPermission, NOT_FOUND)

const create = async (data, idUser) => {
    const values = validate(data)

    if (await Permission.findOne({ where: values })) {
        throw new Error('exist already permission')
    }

    await Permission.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionado Permissão ${values.permission}`, idUser })
}

const update = async (idPermission, data, idUser) => {
    const current = await findById(idPermission)
    const values = validate({ section: current.section, ...data })

    if (await Permission.findOne({ where: { ...values, idPermission: { [Op.ne]: idPermission } } })) {
        throw new Error(`Exist already permission registered: (${values.permission}) `)
    }

    await current.update(values)
    await logService.register({ action: 'Atualizado', description: `Atualizado Permissão ${values.permission}`, idUser })
}

const remove = async (idPermission, idUser) => {
    const current = await findById(idPermission)
    await current.destroy()
    await logService.register({ action: 'Deletado', description: `Deletado Permissão ${current.permission}`, idUser })
}

module.exports = { findAll, findById, create, update, remove }
