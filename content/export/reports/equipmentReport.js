const fs = require('fs')
const { finished } = require('stream/promises')
const PDFDocument = require('pdfkit-table')


const equipmentReport = async (data, address) => {
    // Um documento por relatório: depois de finalizado, ele não pode ser usado de novo
    const doc = new PDFDocument({margin: 30, size: 'A4'})
    const file = fs.createWriteStream(address)
    doc.pipe(file)

    const headers = [
        {label: 'IdEquipment', property: 'idEquipment', width: 80},
        {label: 'codProd', property: 'codProd', width: 80},
        {label: 'equipment', property: 'equipment', width: 80},
        {label: 'type', property: 'type', width: 80},
        {label: 'value', property: 'value', width: 80},
        {label: 'entryDate', property: 'entryDate', width: 80},
        {label: 'returnDate', property: 'returnDate', width: 80}  
    ]

    const datas = data.map((item) => ({
        idEquipment: item.idEquipment,
        codProd: item.codProd,
        equipment: item.equipment,
        type: item.type,
        value: item.value.toLocaleString('pt-br', {style: 'currency', currency: 'BRL'}),
        entryDate: new Date(item.entryDate).toLocaleDateString('pt-br', {timeZone: 'UTC'}),
        returnDate: item.returnDate ? new Date(item.returnDate).toLocaleDateString('pt-br', {timeZone: 'UTC'}) : ''
    }))


    const tableJson = {
        headers: headers,
        datas: datas,
        options: {
            width: 800
        }
    }


    doc.fontSize(16).text('Lista de Equipamentos', {align: 'center'})
    doc.moveDown()
    doc.table(JSON.stringify(tableJson))
    doc.end()
    await finished(file)
}

module.exports = {equipmentReport}