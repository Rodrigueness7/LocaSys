// Usado por usuário, fornecedor e contato
const isValidEmail = (value) => /^[a-zA-Z0-9_.+-]*[a-zA-Z][a-zA-Z0-9_.+-]*@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(value)

module.exports = { isValidEmail }
