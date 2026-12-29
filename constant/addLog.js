// Ponte temporária: usar service/logService.js
const logService = require('../service/logService')

const CreateLog = (data, action, description, req) => logService.register({ action, description: `${description} ${data}`, idUser: req.user.idUser })

module.exports = { CreateLog }
