const jwt = require('jsonwebtoken')
const User = require('../model/User')
const profilePermissionService = require('./profilePermissionService')
const { validatePassword } = require('./passwordRules')
const { checkPassword } = require('../constant/crypt')

const login = async (username, password) => {
    validatePassword(password ?? '')

    // Mesma mensagem para usuário inexistente, inativado, sem senha ou senha errada
    const user = await User.findOne({ where: { username: username ?? '' } })
    const canLogin = user && user.deletionDate === null && user.password

    if (!canLogin || !await checkPassword(password, user.password)) {
        throw new Error('Username or password invalid')
    }

    const { idUser, idProfile } = user
    const permission = await profilePermissionService.findAllowedIds(idProfile)

    return jwt.sign({ idUser, user: user.username, idProfile, permission }, process.env.secret_key, { expiresIn: '24h' })
}

module.exports = { login }
