const fs = require('fs').promises
const path = require('path')

// Os arquivos vão sempre para uma pasta definida pelo servidor, nunca para um caminho enviado na requisição
const exportPath = async (fileName) => {
    const directory = path.resolve(process.env.EXPORT_DIR || './exports')
    await fs.mkdir(directory, { recursive: true })
    return path.join(directory, fileName)
}

module.exports = { exportPath }
