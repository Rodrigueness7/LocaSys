const situationService = require('../service/situationService')
const { handleRequest } = require('./handleRequest')

const findAll = handleRequest(() => situationService.findAll())

const findById = handleRequest((req) => situationService.findById(req.params.id))

module.exports = { findAll, findById }
