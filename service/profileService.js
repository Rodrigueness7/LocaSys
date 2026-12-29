const { Op } = require('sequelize')
const Profile = require('../model/Profile')
const User = require('../constant/tbUser')
const logService = require('./logService')
const { findOrFail } = require('./findOrFail')
const { required } = require('./validation')

const NOT_FOUND = 'Profile not found'

// Perfis criados com o sistema: não podem ser renomeados nem excluídos
const DEFAULT_PROFILES = { 1: 'Administrador', 2: 'Usuario' }

const validate = (data) => ({ profile: required(data.profile, 'Invalid profile') })

const findAll = () => Profile.findAll()

const findById = (idProfile) => findOrFail(Profile, idProfile, NOT_FOUND)

const create = async (data, idUser) => {
    const values = validate(data)

    if (await Profile.findOne({ where: values })) {
        throw new Error('Profile already exist')
    }

    await Profile.create(values)
    await logService.register({ action: 'Adicionado', description: `Adicionado Perfil ${values.profile}`, idUser })
}

const update = async (idProfile, data, idUser) => {
    const values = validate(data)
    const defaultName = DEFAULT_PROFILES[idProfile]

    if (defaultName && values.profile !== defaultName) {
        throw new Error('This profile not can altered name')
    }
    if (await User.findOne({ where: { idProfile } })) {
        throw new Error('Exist user registered in this profile')
    }
    if (await Profile.findOne({ where: { ...values, idProfile: { [Op.ne]: idProfile } } })) {
        throw new Error(`Exist already profile registered: (${values.profile}) `)
    }

    const current = await findById(idProfile)
    await current.update(values)
    await logService.register({ action: 'Atualizado', description: `Atualizado Perfil ${values.profile}`, idUser })
}

const remove = async (idProfile, idUser) => {
    if (DEFAULT_PROFILES[idProfile]) {
        throw new Error('This profile not can removed')
    }
    if (await User.count({ where: { idProfile } }) > 0) {
        throw new Error('You cannot delete a Profile, as it is registered in the User table')
    }

    const current = await findById(idProfile)
    await current.destroy()
    await logService.register({ action: 'Deletado', description: `Deletado Perfil ${current.profile}`, idUser })
}

module.exports = { DEFAULT_PROFILES, findAll, findById, create, update, remove }
