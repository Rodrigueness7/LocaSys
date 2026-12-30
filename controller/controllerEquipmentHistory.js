const equipmentHistoryService = require('../service/equipmentHistoryService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => equipmentHistoryService.findAll())

const findId = handleRequest((req) => equipmentHistoryService.findById(req.params.idEquipmentHistory))

const find = handleRequest((req) => equipmentHistoryService.find(req.body))

const add = handleRequest(async (req) => {
    await equipmentHistoryService.create(req.body, req.user)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    await equipmentHistoryService.update(req.params.idEquipmentHistory, req.body)
    return { successMessage: 'Updated successfully' }
})

module.exports = { add, findAll, findId, find, update }
