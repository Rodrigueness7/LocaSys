const branchService = require('../service/branchService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => branchService.findAll())

const findId = handleRequest((req) => branchService.findById(req.params.idBranch))

const add = handleRequest(async (req) => {
    await branchService.create(req.body, req.user.idUser)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    await branchService.update(req.params.idBranch, req.body, req.user.idUser)
    return { successMessage: 'Update successfully' }
})

const inactivate = handleRequest(async (req) => {
    await branchService.inactivate(req.params.idBranch, req.body.deletionDate, req.user.idUser)
    return { successMessage: 'Successfully inactivated' }
})

module.exports = { add, findAll, update, inactivate, findId }
