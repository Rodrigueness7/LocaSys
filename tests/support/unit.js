// Testes unitários não usam banco: a configuração é falsa de propósito, para que qualquer acesso acidental falhe
Object.assign(process.env, {
    db_name: 'sem_banco_nos_testes_unitarios',
    db_username: 'ninguem',
    db_password: 'nenhuma',
    db_host: 'banco.invalid',
    db_dialect: 'mariadb',
    db_logging: 'false',
    secret_key: 'chave-usada-somente-nos-testes'
})

const jwt = require('jsonwebtoken')

const requestOf = (data = {}, changes = {}) => ({
    headers: { authorization: jwt.sign({ idUser: 1, idProfile: 1, permission: [], ...data }, process.env.secret_key) },
    params: {},
    body: {},
    ...changes
})

// Guarda a resposta que o Express enviaria
const createResponse = () => ({
    statusCode: undefined,
    body: undefined,
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body; return this }
})

module.exports = { requestOf, createResponse }
