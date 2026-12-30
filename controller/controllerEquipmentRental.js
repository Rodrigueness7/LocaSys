const equipmentRentalService = require('../service/equipmentRentalService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => equipmentRentalService.findAll())

const findId = handleRequest((req) => equipmentRentalService.findById(req.params.idEquipmentRental))

const find = handleRequest((req) => equipmentRentalService.find(req.body))

const inspectFile = handleRequest((req) => equipmentRentalService.inspectSpreadsheet(req.file))

const addFile = handleRequest(async (req) => {
    await equipmentRentalService.importSpreadsheet(req.body, req.user.idUser)
    return { successMessage: 'Add successfully' }
})

const removerAll = handleRequest(async (req) => {
    await equipmentRentalService.removePeriod(req.body, req.user.idUser)
    return { successMessage: 'Deleted all equipment rental' }
})

module.exports = { inspectFile, addFile, findAll, find, findId, removerAll }
