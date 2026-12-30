const fs = require('fs').promises
const multer = require('multer')

const deleteFile = async () => {
    try {
        const files = await fs.readdir('./uploads')
        await Promise.all(files.map(file => fs.unlink(`./uploads/${file}`)))
    } catch (error) {
        // Pasta ou arquivo já removido: não há nada para apagar
        if (error.code !== 'ENOENT') throw error
    }
}

const uploadFiles = () => {

    const storage = multer.diskStorage({
        destination: function (req, file, cb) {
            fs.mkdir('./uploads', { recursive: true }).then(() => cb(null, './uploads'), cb)
        },
        filename: function (req, file, cb) {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
            cb(null, uniqueSuffix + file.originalname)
        }
    })
    return multer({ storage: storage })
}



// Para ler o arquivo sem gravar no disco
const fileInMemory = () => multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } })

module.exports = { uploadFiles, deleteFile, fileInMemory }