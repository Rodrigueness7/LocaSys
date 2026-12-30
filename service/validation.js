const { isValidEmail } = require('../constant/emailFormat')

const isEmpty = (value) => value == null || value == ''

const required = (value, message) => {
    if (isEmpty(value)) {
        throw new Error(message)
    }
    return value
}

// Para campos em que zero ou texto vazio são valores aceitos
const defined = (value, message) => {
    if (value == null) {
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

module.exports = { required, defined, optional, optionalEmail }
