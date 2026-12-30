const contactService = require('../service/contactService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => contactService.findAll())

const findId = handleRequest((req) => contactService.findById(req.params.id))

const add = handleRequest(async (req) => {
    await contactService.create(req.body, req.user.idUser)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    await contactService.update(req.params.id, req.body, req.user.idUser)
    return { successMessage: 'Updated successfully' }
})

const inactivate = handleRequest(async (req) => {
    await contactService.inactivate(req.params.id, req.body.deletionDate, req.user.idUser)
    return { successMessage: 'Successfully inactivated' }
})

module.exports = { add, findAll, inactivate, findId, update }
