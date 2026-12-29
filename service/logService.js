const Log = require('../model/Log')

// O log não pode desfazer nem impedir uma operação que já foi gravada
const register = async ({ action, description, idUser }) => {
    try {
        const log = new Log({ idLog: 0, action, description, idUser })
        await log.insertLog(log)
    } catch (error) {
        console.error('Log não registrado:', error.message)
    }
}

module.exports = { register }
