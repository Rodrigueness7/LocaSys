const sectorService = require('../service/sectorService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => sectorService.findAll())

const findId = handleRequest((req) => sectorService.findById(req.params.id))

const add = handleRequest(async (req) => {
    await sectorService.create(req.body, req.user.idUser)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    await sectorService.update(req.params.id, req.body, req.user.idUser)
    return { successMessage: 'Update successfully' }
})

const inactivate = handleRequest(async (req) => {
    await sectorService.inactivate(req.params.idSector, req.body.deletionDate, req.user.idUser)
    return { successMessage: 'Successfully inactivated' }
})

module.exports = { add, findAll, findId, update, inactivate }
