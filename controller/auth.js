require('dotenv').config()
const jwt = require('jsonwebtoken')

function verifyToken(req, res, next) {
    const token = req.headers['authorization']

    if (!token) {
        return res.status(401).json({ message: 'Invalid token' })
    }

    jwt.verify(token, process.env.secret_key, (error, user) => {
        if (error) {
            return res.status(401).json({ message: 'Invalid or expired token' })
        }
        req.user = user
        next()
    })
}

module.exports = { verifyToken }