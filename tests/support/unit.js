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

const { mock } = require('node:test')
const jwt = require('jsonwebtoken')

// Requisição como chega ao controller: com o token e o usuário já identificado por verifyToken
const requestOf = (data = {}, changes = {}) => {
    const user = { idUser: 1, idProfile: 1, permission: [], ...data }
    return { headers: { authorization: jwt.sign(user, process.env.secret_key) }, user, params: {}, body: {}, ...changes }
}

// Guarda a resposta que o Express enviaria
const createResponse = () => ({
    statusCode: undefined,
    body: undefined,
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body; return this }
})

// Troca as consultas de um model por respostas prontas. Sem indicar nada, o banco parece vazio
const stubModel = (model, { found = null, repeated = null, list = [], count = 0 } = {}) => ({
    findByPk: mock.method(model, 'findByPk', async () => found),
    findOne: mock.method(model, 'findOne', async () => repeated),
    findAll: mock.method(model, 'findAll', async () => list),
    count: mock.method(model, 'count', async () => count),
    create: mock.method(model, 'create', async () => {}),
    bulkCreate: mock.method(model, 'bulkCreate', async () => {}),
    destroy: mock.method(model, 'destroy', async () => {}),
    update: mock.method(model, 'update', async () => {})
})

// Registro já gravado: guarda o que foi pedido para alterar
const savedItem = (values) => ({
    ...values,
    update: mock.fn(async function (changes) { Object.assign(this, changes) }),
    destroy: mock.fn(async () => {})
})

const argumentsOf = (mocked, call = 0) => mocked.mock.calls[call]?.arguments

// Executa o que está dentro da transação sem abrir uma no banco
const stubTransaction = () => mock.method(require('../../database/db'), 'transaction', async (work) => work({}))

module.exports = { requestOf, createResponse, stubModel, savedItem, argumentsOf, stubTransaction }
