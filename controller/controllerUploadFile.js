const storage = require('../content/storageFile/storage')

const uploadFile = (req, res) => {
    try {
        res.status(200).json({ successMessage: "file upload successful" })
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }

}

const deleteFile = async (req, res) => {
    try {
        await storage.deleteFile()
        res.status(200).json({ successMessage: 'Files deleted successfully' })
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}
module.exports = { uploadFile, deleteFile }