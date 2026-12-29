const profilePermissionService = require('../service/profilePermissionService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => profilePermissionService.findAll())

const findId = handleRequest((req) => profilePermissionService.findById(req.params.id))

const findSectionIdProfile = handleRequest((req) => profilePermissionService.findByProfile(req.params.id))

const add = handleRequest(async (req) => {
    await profilePermissionService.create(req.body)
    return { successMessage: 'Add successfuly' }
}, 201)

const update = handleRequest(async (req) => {
    await profilePermissionService.update(req.body)
    return { successMessage: 'Updated successfully' }
})

const remover = handleRequest(async (req) => {
    await profilePermissionService.removeByProfile(req.params.idProfile)
    return { successMessage: 'Deleted successfully' }
})

module.exports = { add, findId, findSectionIdProfile, findAll, update, remover }
