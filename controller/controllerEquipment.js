const equipmentService = require('../service/equipmentService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest((req) => equipmentService.findAll(req.user))

const findId = handleRequest((req) => equipmentService.findById(req.params.idEquipment, req.user))

const find = handleRequest((req) => equipmentService.find(req.body, req.user))

const add = handleRequest(async (req) => {
    await equipmentService.create(req.body, req.user)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    await equipmentService.update(req.params.idEquipment, req.body, req.user)
    return { successMessage: 'Updated successfully' }
})

const transfer = handleRequest(async (req) => {
    await equipmentService.transfer(req.params.idEquipment, req.body, req.user)
    return { successMessage: 'Updated successfully' }
})

const returned = handleRequest(async (req) => {
    await equipmentService.giveBack(req.params.idEquipment, req.body, req.user)
    return { successMessage: 'Returned successfully' }
})

const reactive = handleRequest(async (req) => {
    await equipmentService.reactivate(req.params.idEquipment, req.body, req.user)
    return { successMessage: 'Reactivated successfully' }
})

const remover = handleRequest(async (req) => {
    await equipmentService.remove(req.params.idEquipment, req.body, req.user)
    return { successMessage: 'Deleted successfully' }
})

const exportXlsx = handleRequest(async () => {
    await equipmentService.exportXlsx()
    return { successMessage: 'File generated successfully' }
})

const exportPdf = handleRequest(async (req) => {
    await equipmentService.exportPdf(req.body)
    return { successMessage: 'File generated successfully' }
})

module.exports = { add, findAll, find, findId, update, transfer, returned, reactive, exportXlsx, exportPdf, remover }
