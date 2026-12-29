const Equipment = require('../model/Equipment')
const { exportPath } = require('../content/export/exportPath')

const add = async (req, res) => {
    try {
        const equipment = new Equipment(req.body, req)
        await equipment.insert(equipment, res, req)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const findAll = async (req, res) => {
    try {
        await Equipment.selectAll(res, req)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const findId = async (req, res) => {
    try {
        await Equipment.selectId(req, res)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const find = async (req, res) => {
    try {
        await Equipment.select(req.body, res)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const update = async (req, res) => {
    try {
        const equipment = new Equipment(req.body, req)
        await equipment.update(req, equipment, res)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const transfer = async (req, res) => {
    try {
        await Equipment.transfer(req, req.body, res)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const returned = async (req, res) => {
    try {
        await Equipment.return(req, req.body, res)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const reactive = async (req, res) => {
    try {
        await Equipment.reactive(req, req.body, res)        
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }   
}

const remover = async (req, res) => {
    try {
        await Equipment.remover(req, req.body, res)
    } catch (error) {
        res.status(400).json({errorMessage: error.message})
    }
}

const exportXlsx = async (req, res) => {
    try {
        let address = await exportPath('equipment.xlsx')
        await Equipment.exportlXlsx(address, res)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

const exportPdf = async (req, res) => {
    try {
        let address = await exportPath('equipment.pdf')
        await Equipment.export(address, req.body, res)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

module.exports = { add, findAll, find, findId, update, transfer, returned, reactive, exportXlsx, exportPdf, remover}