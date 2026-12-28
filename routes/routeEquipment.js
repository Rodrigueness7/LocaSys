const express = require('express')
const routeEquipment = express.Router()
const controller = require('../controller/controllerEquipment')
const {verifyToken} = require('../controller/auth')
const {checkAcess} = require('../controller/checkAcess')

routeEquipment.get('/findAllEquipment', verifyToken, checkAcess('equipment'), controller.findAll)
routeEquipment.get('/findEquipment', verifyToken, checkAcess('equipment'), controller.find)
routeEquipment.get('/findEquipmentId/:idEquipment', verifyToken, checkAcess('equipment'), controller.findId)
routeEquipment.post('/addEquipment', verifyToken, checkAcess('equipment'), controller.add)
routeEquipment.post('/exportFileXlsx', verifyToken, checkAcess('equipment', 'Ler'), controller.exportXlsx)
routeEquipment.post('/exportFilePdf', verifyToken, checkAcess('equipment', 'Ler'), controller.exportPdf)
routeEquipment.put('/updateEquipment/:idEquipment', verifyToken, checkAcess('equipment'), controller.update)
routeEquipment.put('/transferEquipment/:idEquipment', verifyToken, checkAcess('equipment'), controller.transfer)
routeEquipment.put('/returnEquipment/:idEquipment', verifyToken, checkAcess('equipment'), controller.returned)
routeEquipment.put('/reactivateEquipment/:idEquipment', verifyToken, checkAcess('equipment'), controller.reactive)
routeEquipment.put('/deleteEquipment/:idEquipment', verifyToken, checkAcess('equipment'), controller.remover)


module.exports = routeEquipment