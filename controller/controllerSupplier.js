const supplierService = require('../service/supplierService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => supplierService.findAll())

const find = handleRequest((req) => supplierService.findById(req.params.id))

const add = handleRequest(async (req) => {
    await supplierService.create(req.body, req.user.idUser)
    return { successMessage: 'Add successufully' }
}, 201)

const update = handleRequest(async (req) => {
    const { inUse } = await supplierService.update(req.params.id, req.body, req.user.idUser)

    return inUse
        ? { successMessageObs: 'Successful update - the CNPJ was not changed because equipment was already registered for this supplier .' }
        : { successMessage: 'Update success' }
})

const inactivate = handleRequest(async (req) => {
    await supplierService.inactivate(req.params.idSupplier, req.body.deletionDate, req.user.idUser)
    return { successMessage: 'Successfully inactivated' }
})

module.exports = { add, findAll, find, update, inactivate }
