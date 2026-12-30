const typeEquipmentService = require('../service/typeEquipmentService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => typeEquipmentService.findAll())

const findId = handleRequest((req) => typeEquipmentService.findById(req.params.idTypeEquipment))

const add = handleRequest(async (req) => {
    await typeEquipmentService.create(req.body, req.user.idUser)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    await typeEquipmentService.update(req.params.idTypeEquipment, req.body, req.user.idUser)
    return { successMessage: 'Updated successfully' }
})

const remover = handleRequest(async (req) => {
    await typeEquipmentService.remove(req.params.idTypeEquipment, req.user.idUser)
    return { successMessage: 'Delete Type Equipment' }
})

module.exports = { add, findAll, findId, update, remover }
