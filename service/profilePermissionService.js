const ProfilePermission = require('../model/Profile_permission')
const Profile = require('../model/Profile')
const Permission = require('../model/Permission')
const { DEFAULT_PROFILES } = require('./profileService')
const { findOrFail } = require('./findOrFail')
const { required } = require('./validation')

const attributes = ['idProfile_permission', 'allow']
const withNames = [{ model: Profile, attributes: ['profile'] }, { model: Permission, attributes: ['permission'] }]

const findAll = () => ProfilePermission.findAll({ attributes, include: withNames })

const findById = (idProfilePermission) =>
    findOrFail(ProfilePermission, idProfilePermission, 'Profile permission not found', { attributes, include: withNames })

const findByProfile = (idProfile) => ProfilePermission.findAll({
    where: { idProfile },
    attributes,
    include: { model: Permission, attributes: ['permission', 'section'] }
})

// Só libera quando existe o registro e ele está marcado
const isAllowed = async (idProfile, permission, section) => {
    const access = await ProfilePermission.findOne({
        where: { idProfile },
        attributes,
        include: { model: Permission, attributes: [], where: { permission, section } }
    })
    return access?.allow === true
}

const findAllowedIds = async (idProfile) => {
    const allowed = await ProfilePermission.findAll({ where: { idProfile, allow: true }, attributes: ['idPermission'] })
    return allowed.map(item => item.idPermission)
}

// A tela envia o nome do perfil, porque ele acabou de ser criado
const create = async (items) => {
    const names = new Set(items.map(item => item.profile))
    const profile = names.size === 1 ? await Profile.findOne({ where: { profile: items[0].profile ?? '' } }) : null

    if (!profile) {
        throw new Error('invalid Profile Id')
    }

    const { idProfile } = profile
    const values = items.map(item => ({
        idProfile,
        idPermission: required(item.idPermission, 'Invalid Permission id'),
        allow: item.allow ?? false
    }))

    if (await ProfilePermission.findOne({ where: { idProfile, idPermission: values.map(item => item.idPermission) } })) {
        throw new Error('Permission already exists for this profile')
    }

    // Um comando só: grava todas as permissões ou nenhuma
    await ProfilePermission.bulkCreate(values)
}

const update = async (items) => {
    const idsWith = (allow) => items.filter(item => Boolean(item.allow) === allow).map(item => item.idProfile_permission)

    for (const allow of [true, false]) {
        const ids = idsWith(allow)
        if (ids.length > 0) {
            await ProfilePermission.update({ allow }, { where: { idProfile_permission: ids } })
        }
    }
}

const removeByProfile = async (idProfile) => {
    if (DEFAULT_PROFILES[idProfile]) {
        throw new Error('cannot delete permission for this profile')
    }
    await ProfilePermission.destroy({ where: { idProfile } })
}

module.exports = { findAll, findById, findByProfile, isAllowed, findAllowedIds, create, update, removeByProfile }
