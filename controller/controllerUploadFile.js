const storage = require('../content/storageFile/storage')
const { handleRequest } = require('./handleRequest')

// O arquivo já foi gravado pelo multer, na rota
const uploadFile = handleRequest(() => ({ successMessage: 'file upload successful' }))

const deleteFile = handleRequest(async () => {
    await storage.deleteFile()
    return { successMessage: 'Files deleted successfully' }
})

module.exports = { uploadFile, deleteFile }
