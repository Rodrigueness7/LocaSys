const fs = require('fs').promises
const xlsx = require('xlsx')
const { changeKeyObejct } = require('../../constant/changeKeyObejct')
const { findTitles } = require('./rentalColumns')

const readXlsx = async (req) => {

    let cell1 = req.cell1
    let cell2 = req.cell2
    let idBranch = req.idBranch
    let releaseDate = req.releaseDate
    let initPeriod = req.initPeriod
    let finishPeriod = req.finishPeriod

    let file = []
    let dataXlsx = []
    const dados = await fs.readdir('./uploads')
    dados.map(values => {
        file.push(values)
    })
    const workbook = xlsx.readFile(`./uploads/${file[file.length - 1]}`)
    const sheetName = workbook.SheetNames[0]
    const sheet = workbook.Sheets[sheetName]
    const jsonData = xlsx.utils.sheet_to_json(sheet, {range: `${cell1}:${cell2}`})
    const [header = []] = xlsx.utils.sheet_to_json(sheet, {range: `${cell1}:${cell2}`, header: 1})
    const titles = findTitles(header)

    jsonData.map(async data => {
        for (const [field, title] of Object.entries(titles)) {
            changeKeyObejct(data, field, title)
        }

        const regex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
        data.init = !regex.test(data.init) ? null : data.init
        data.finish = !regex.test(data.finish) ? null : data.finish
        data.entry = !regex.test(data.entry) ? null : data.entry
        data.output = !regex.test(data.output) ? null : data.output

       data.idBranch = idBranch,
       data.releaseDate = releaseDate
       data.initPeriod = initPeriod
       data.finishPeriod = finishPeriod

        return dataXlsx.push(data)
       
    })
   
    return dataXlsx
}

module.exports = { readXlsx }