// Títulos aceitos em cada coluna da planilha de aluguel.
// Se outra locadora usar um título diferente, basta acrescentá-lo aqui
const TITLES = {
    codProd: ['Nº K&M', 'Código', 'Patrimônio'],
    proposal: ['Proposta'],
    description: ['Descrição'],
    init: ['Início'],
    finish: ['Fim'],
    entry: ['Entrada'],
    output: ['Saída'],
    value: ['Valor']
}

// Diz qual título a planilha usa para cada campo
const findTitles = (header) => Object.fromEntries(
    Object.entries(TITLES).map(([field, titles]) => [field, titles.find(title => header.includes(title))])
)

module.exports = { findTitles }
