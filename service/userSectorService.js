const UserSector = require('../model/Users_sectors')
const User = require('../model/User')
const Sector = require('../model/Sector')
const { findOrFail } = require('./findOrFail')
const { required } = require('./validation')

const NOT_FOUND = 'User sector not found'
const options = {
    attributes: ['idUserSector', 'idUser', 'idSector'],
    include: [{ model: User, attributes: ['username'] }, { model: Sector, attributes: ['sector'] }]
}

const validate = (data) => ({
    idUser: required(data.idUser, 'Invalid User id'),
    idSector: required(data.idSector, 'Invalid Sector id')
})

const findAll = () => UserSector.findAll(options)

const findById = (idUserSector) => findOrFail(UserSector, idUserSector, NOT_FOUND, options)

const create = async (data) => {
    await UserSector.create(validate(data))
}

const update = async (idUserSector, data) => {
    const values = validate(data)
    const current = await findOrFail(UserSector, idUserSector, NOT_FOUND)
    await current.update(values)
}

const remove = async (idUserSector) => {
    const current = await findOrFail(UserSector, idUserSector, NOT_FOUND)
    await current.destroy()
}

module.exports = { findAll, findById, create, update, remove }
