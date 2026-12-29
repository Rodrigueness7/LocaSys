const { isValidEmail } = require('../constant/emailFormat')

const isEmpty = (value) => value == null || value == ''

const required = (value, message) => {
    if (isEmpty(value)) {
        throw new Error(message)
    }
    return value
}

const optional = (value) => isEmpty(value) ? null : value

const optionalEmail = (value) => {
    if (isEmpty(value)) return null

    if (!isValidEmail(value)) {
        throw new Error('Email is not valid')
    }
    return value
}

module.exports = { required, optional, optionalEmail }
