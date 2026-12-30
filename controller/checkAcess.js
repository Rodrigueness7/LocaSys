const profilePermissionService = require('../service/profilePermissionService')

const ACTIONS = { GET: 'Ler', POST: 'Adicionar', PUT: 'Atualizar', DELETE: 'Deletar' }

// Usar depois de verifyToken, que identifica o usuário.
// requiredAction permite exigir uma ação diferente da deduzida pelo método HTTP
const checkAcess = (section, requiredAction) => async (req, res, next) => {
    try {
        const action = requiredAction ?? ACTIONS[req.method]

        if (!await profilePermissionService.isAllowed(req.user.idProfile, action, section)) {
            throw new Error('Usuário sem permissão')
        }
    } catch (error) {
        return res.status(403).json({ errorMessage: error.message })
    }
    next()
}

module.exports = { checkAcess }
