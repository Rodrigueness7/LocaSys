const permissionService = require('../service/permissionService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => permissionService.findAll())

const find = handleRequest((req) => permissionService.findById(req.params.id))

const add = handleRequest(async (req) => {
    await permissionService.create(req.body, req.user.idUser)
    return { successMessage: 'Add successufully' }
}, 201)

const update = handleRequest(async (req) => {
    await permissionService.update(req.params.id, req.body, req.user.idUser)
    return { successMessage: 'updated successfully' }
})

const remover = handleRequest(async (req) => {
    await permissionService.remove(req.params.id, req.user.idUser)
    return { successMessage: 'Delete successfully' }
})

module.exports = { add, findAll, find, update, remover }
