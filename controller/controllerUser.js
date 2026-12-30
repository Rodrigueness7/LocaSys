const userService = require('../service/userService')
const authService = require('../service/authService')
const { handleRequest } = require('./handleRequest')

const login = handleRequest(async (req) => {
    const token = await authService.login(req.body.username, req.body.password)
    return { successMessage: 'Logged in user', token }
})

const findAll = handleRequest(() => userService.findAll())

const findId = handleRequest((req) => userService.findById(req.params.id))

const find = handleRequest((req) => userService.find(req.body))

const add = handleRequest(async (req) => {
    await userService.create(req.body, req.user)
    return { successMessage: 'Add successfully' }
}, 201)

const update = handleRequest(async (req) => {
    const { hasEquipment } = await userService.update(req.params.id, req.body, req.user)

    return hasEquipment
        ? { successMessageObs: 'Updated with success, but was only updated Cpf, E-mail and Profile, since exist registered of equipments for this user' }
        : { successMessage: 'Update with successfully' }
})

const inactivate = handleRequest(async (req) => {
    await userService.inactivate(req.params.id, req.body.deletionDate, req.user)
    return { successMessage: 'Successfully inactivated' }
})

module.exports = { add, findAll, findId, find, login, update, inactivate }
