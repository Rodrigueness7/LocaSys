const { Op } = require('sequelize')
const User = require('../model/User')
const Profile = require('../model/Profile')
const Equipment = require('../model/Equipment')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { validatePassword } = require('./passwordRules')
const { required, optionalEmail } = require('./validation')
const { cryptPassword } = require('../constant/crypt')
const { toDateOnly } = require('../constant/localTime')
const { USER_PASSWORD } = require('../constant/permissionIds')

const NOT_FOUND = 'User not found'
const attributes = ['idUser', 'username', 'firstName', 'lastName', 'cpf', 'email']

// Quem não tem a permissão de senha não consegue definir uma
const validateNewPassword = ({ password, confirmationPassword }, currentUser) => {
    if (!password || !currentUser.permission.includes(USER_PASSWORD)) return null

    validatePassword(password)
    if (confirmationPassword !== password) {
        throw new Error('Password do not match')
    }
    return password
}

const validate = (data, currentUser) => {
    const values = {
        firstName: required(data.firstName, 'Invalid First Name'),
        lastName: required(data.lastName, 'Invalid Last Name'),
        cpf: data.cpf,
        username: required(data.username, 'Invalid User')
    }
    if (data.cpf == null) {
        throw new Error('Invalid cpf')
    }

    const password = validateNewPassword(data, currentUser)
    values.email = optionalEmail(data.email)
    if (values.email && data.confirmationEmail !== values.email) {
        throw new Error('Email do not match')
    }

    values.idProfile = required(data.idProfile, 'Invalid Profile id')
    return { values, password }
}

const findRepeated = ({ username, email }, ignoredId = 0) => User.findAll({
    where: {
        idUser: { [Op.ne]: ignoredId },
        [Op.or]: [{ username }, ...(email ? [{ email }] : [])]
    },
    attributes: ['idUser', 'username']
})

const findAll = () => User.findAll({
    attributes: [...attributes, 'deletionDate'],
    include: { model: Profile, attributes: ['idProfile', 'profile'] },
    where: { deletionDate: null }
})

const findById = (idUser) => findOrFail(User, idUser, NOT_FOUND, {
    attributes,
    include: { model: Profile, attributes: ['profile'] }
})

const find = (filters) => User.findAll({
    where: Object.fromEntries(['username', 'firstName', 'lastName', 'email'].map(field => [field, { [Op.like]: filters[field] || '%' }])),
    attributes,
    include: { model: Profile, attributes: ['profile'] }
})

const create = async (data, currentUser) => {
    const { values, password } = validate(data, currentUser)

    if ((await findRepeated(values)).length > 0) {
        throw new Error('Username or email already registered')
    }

    await User.create({ ...values, password: password && await cryptPassword(password) })
    await logService.register({ action: 'Adicionado', description: `Adicionado usuário ${values.username}`, idUser: currentUser.idUser })
}

// Devolve se o usuário tem equipamento, para a tela avisar o que não foi alterado
const update = async (idUser, data, currentUser) => {
    const { values, password } = validate(data, currentUser)

    const repeated = await findRepeated(values, idUser)
    if (repeated.length > 0) {
        throw new Error(`Exist already users registered: (${repeated.map(item => item.username).join(', ')}) `)
    }

    const current = await findOrFail(User, idUser, NOT_FOUND)
    const hasEquipment = Boolean(await Equipment.findOne({ where: { idUser } }))
    const { cpf, email, idProfile } = values

    await current.update({
        ...(hasEquipment ? { cpf, email, idProfile } : values),
        ...(password && { password: await cryptPassword(password) })
    })
    await logService.register({ action: 'Atualizado', description: `Atualizado usuário ${values.username}`, idUser: currentUser.idUser })

    return { hasEquipment }
}

// Equipamentos devolvidos ou excluídos não impedem
const inactivate = async (idUser, deletionDate, currentUser) => {
    const inUse = await Equipment.count({ where: { idUser, returnDate: null, deletedAt: null } })
    if (inUse > 0) {
        throw new Error(`Não é possível inativar: o usuário tem ${inUse} equipamento(s). Transfira ou devolva antes`)
    }

    const current = await findOrFail(User, idUser, NOT_FOUND)
    await current.update({ deletionDate: toDateOnly(deletionDate) })
    await logService.register({ action: 'Deletado', description: `Deletado usuário ${current.username}`, idUser: currentUser.idUser })
}

module.exports = { findAll, findById, find, create, update, inactivate }
