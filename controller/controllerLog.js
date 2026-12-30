const logService = require('../service/logService')
const { handleRequest } = require('./handleRequest')

const findAllLog = handleRequest(() => logService.findAll())

const findLog = handleRequest((req) => logService.find(req.body))

module.exports = { findAllLog, findLog }
