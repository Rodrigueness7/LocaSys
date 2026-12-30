const userSectorService = require('../service/userSectorService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => userSectorService.findAll())

const findId = handleRequest((req) => userSectorService.findById(req.params.id))

const add = handleRequest(async (req) => {
    await userSectorService.create(req.body)
    return { successMessage: 'Add successfuly' }
}, 201)

const update = handleRequest(async (req) => {
    await userSectorService.update(req.body.idUserSector, req.body)
    return { successMessage: 'Updated successfully' }
})

const remover = handleRequest(async (req) => {
    await userSectorService.remove(req.params.id)
    return { successMessage: 'Delete successfully' }
})

module.exports = { add, findAll, findId, update, remover }
