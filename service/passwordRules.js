const RULES = [
    [(password) => password.length >= 8, 'Our password must be at least 8 characters'],
    [(password) => /[a-z]/i.test(password), 'Your password must contain at least one letter.'],
    [(password) => /[0-9]/.test(password), 'Your password must contain at least one digit.'],
    [(password) => /[~`´!@#$%^&*()+={}[\]|\\:;"'<>,.?/_₹-]/.test(password), 'Your password must contain at least one Special symbol']
]

const validatePassword = (password) => {
    const broken = RULES.find(([isValid]) => !isValid(password))

    if (broken) {
        throw new Error(broken[1])
    }
    return password
}

module.exports = { validatePassword }
