const express = require('express')
const routeUpload = express.Router()
const storage = require('../content/storageFile/storage')
const controllerUploadFile = require('../controller/controllerUploadFile')
const auth = require('../controller/auth')
const {checkAcess} = require('../controller/checkAcess')

routeUpload.post('/uploadFile', auth.verifyToken, checkAcess('equipmentRental'), storage.uploadFiles().single('file'), controllerUploadFile.uploadFile)
routeUpload.delete('/deleteFile', auth.verifyToken, checkAcess('equipmentRental'), controllerUploadFile.deleteFile)

module.exports = routeUpload