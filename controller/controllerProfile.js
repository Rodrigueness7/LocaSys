const profileService = require('../service/profileService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => profileService.findAll())

const find = handleRequest((req) => profileService.findById(req.params.id))

const add = handleRequest(async (req) => {
    await profileService.create(req.body, req.user.idUser)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    await profileService.update(req.params.id, req.body, req.user.idUser)
    return { successMessage: 'Updated successfully' }
})

const remover = handleRequest(async (req) => {
    await profileService.remove(req.params.id, req.user.idUser)
    return { successMessage: 'Delete profile' }
})

module.exports = { add, findAll, find, update, remover }
