const xlsx = require('xlsx')
const { findTitles } = require('./rentalColumns')

const DATE = '(\\d{2}\\/\\d{2}\\/\\d{4})'
const PERIOD = new RegExp(`${DATE}\\s*(?:a|à|até|-|–)\\s*${DATE}`, 'i')

const toDay = ([day, month, year]) => `${year}-${month}-${day}`

const datesOf = (cell) => {
    if (cell.t === 'n' && xlsx.SSF.is_date(cell.z)) {
        const { y, m, d } = xlsx.SSF.parse_date_code(cell.v)
        return [toDay([d, m, y].map(part => String(part).padStart(2, '0')))]
    }
    return [...String(cell.v).matchAll(new RegExp(DATE, 'g'))].map(([date]) => toDay(date.split('/')))
}

// Procura "01/01/2026 a 31/01/2026" ou uma linha com a palavra Período e duas datas, acima da tabela
const findPeriod = (rowsAbove) => {
    for (const cells of rowsAbove) {
        const isPeriod = cells.some(({ cell }) => /per[ií]odo/i.test(cell.v)) || cells.some(({ cell }) => PERIOD.test(cell.v))
        const dates = isPeriod ? cells.flatMap(({ cell }) => datesOf(cell)) : []
        if (dates.length === 2) return { initPeriod: dates[0], finishPeriod: dates[1] }
    }
    return { initPeriod: null, finishPeriod: null }
}

// Descobre onde a tabela começa e termina, o período e os outros textos das linhas (entre eles, a filial).
// Devolve null quando os títulos da tabela não são encontrados
const inspectXlsx = (buffer) => {
    const workbook = xlsx.read(buffer, { cellNF: true })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows = []

    for (const [address, cell] of Object.entries(sheet)) {
        if (address.startsWith('!') || cell.v === undefined || cell.v === '') continue
        const { r, c } = xlsx.utils.decode_cell(address)
        ;(rows[r] ??= []).push({ c, cell })
    }

    const titlesOf = (cells = []) => findTitles(cells.map(({ cell }) => cell.v))
    const headerRow = Array.from(rows, titlesOf).findIndex(titles => titles.codProd && titles.description && titles.value)
    if (headerRow === -1) return null

    const titles = titlesOf(rows[headerRow])
    const columnOf = (title) => rows[headerRow].find(({ cell }) => cell.v === title).c
    const columns = Object.values(titles).filter(Boolean).map(columnOf)
    const codeColumn = columnOf(titles.codProd)
    const hasCode = (cells) => cells?.some(({ c, cell }) => c === codeColumn && cell.t === 'n') ?? false

    // A planilha pode ter outra tabela embaixo. A primeira termina na primeira linha sem código
    const below = Array.from(rows.slice(headerRow + 1))
    const end = below.findIndex(cells => !hasCode(cells))
    const table = end === -1 ? below : below.slice(0, end)
    if (table.length === 0) return null

    const lastRow = headerRow + table.length
    return {
        cell1: xlsx.utils.encode_cell({ r: headerRow, c: Math.min(...columns) }),
        cell2: xlsx.utils.encode_cell({ r: lastRow, c: Math.max(...columns) }),
        total: table.length,
        // Linhas com código que ficaram de fora, para a tela avisar
        ignored: below.slice(table.length).filter(hasCode).length,
        ...findPeriod(rows.slice(0, headerRow).filter(Boolean)),
        texts: table.map(cells => cells.filter(({ c, cell }) => cell.t === 's' && !columns.includes(c)).map(({ cell }) => cell.v))
    }
}

module.exports = { inspectXlsx }
