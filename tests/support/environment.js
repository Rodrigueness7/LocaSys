// Prepara um banco e uma pasta só para os testes. Precisa ser carregado antes de qualquer arquivo do sistema
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')

const root = path.resolve(__dirname, '../..')
require('dotenv').config({ path: path.join(root, '.env') })

if (!process.env.db_name) {
    throw new Error('Defina db_name no arquivo .env para executar os testes')
}

const database = process.env.db_name.endsWith('_test') ? process.env.db_name : `${process.env.db_name}_test`

// O nome entra direto no comando que apaga o banco, por isso só aceita caracteres simples
if (!/^\w+_test$/.test(database)) {
    throw new Error(`Nome de banco de teste inválido: ${database}`)
}

process.env.db_name = database
process.env.db_logging = 'false'
process.env.secret_key = 'chave-usada-somente-nos-testes'

// Uploads e exportações usam caminhos relativos: nos testes ficam em uma pasta temporária
const workDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'locasys-test-'))
process.env.EXPORT_DIR = path.join(workDirectory, 'exports')
process.chdir(workDirectory)

const recreateDatabase = async () => {
    const mariadb = require('mariadb')
    const connection = await mariadb.createConnection({
        host: process.env.db_host,
        user: process.env.db_username,
        password: process.env.db_password
    })

    try {
        await connection.query(`DROP DATABASE IF EXISTS \`${database}\``)
        await connection.query(`CREATE DATABASE \`${database}\``)
    } finally {
        await connection.end()
    }
}

const sequelizeCli = (...args) => {
    const cli = path.join(root, 'node_modules/sequelize-cli/lib/sequelize')
    return execFileSync(process.execPath, [cli, ...args], { cwd: root, env: process.env, encoding: 'utf8', stdio: 'pipe' })
}

const removeWorkDirectory = () => {
    process.chdir(root)
    fs.rmSync(workDirectory, { recursive: true, force: true })
}

module.exports = { recreateDatabase, sequelizeCli, removeWorkDirectory, workDirectory }
