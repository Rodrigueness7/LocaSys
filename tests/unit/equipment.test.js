const { test } = require('node:test')
const assert = require('node:assert/strict')
const { requestOf } = require('../support/unit')
const Equipment = require('../../model/Equipment')

const VALUE_PERMISSION = 5
const create = (changes = {}, permission = [VALUE_PERMISSION]) => new Equipment({
    codProd: 100, equipment: 'Dell', idTypeEquipment: 1, value: 10.5, idBranch: 1,
    idUser: 2, idSector: 2, idSupplier: 1, entryDate: '2026-01-31', idSituation: 1, ...changes
}, requestOf({ permission }))

test('aceita um equipamento válido', () => {
    const equipment = create()
    assert.equal(equipment.codProd, 100)
    assert.equal(equipment.value, 10.5)
    assert.equal(equipment.entryDate, '2026-01-31')
})

test('exige nome, tipo, filial, fornecedor, data de entrada e valor', () => {
    for (const field of ['equipment', 'idTypeEquipment', 'idBranch', 'idSupplier', 'entryDate', 'value']) {
        assert.throws(() => create({ [field]: '' }), /invalid/i, field)
    }
})

test('aceita datas nos formatos dia/mês/ano e ano-mês-dia', () => {
    assert.equal(create({ entryDate: '31/01/2026' }).entryDate, '2026-01-31')
    assert.equal(create({ returnDate: '28/02/2026' }).returnDate, '2026-02-28')
    assert.throws(() => create({ entryDate: 'texto' }))
})

test('usuário, setor, situação e devolução vazios viram nulos', () => {
    const equipment = create({ idUser: '', idSector: '', idSituation: '', returnDate: '' })
    assert.deepEqual(
        [equipment.idUser, equipment.idSector, equipment.idSituation, equipment.returnDate],
        [null, null, null, null]
    )
})

test('código pode ser nulo, mas não zero nem vazio', () => {
    assert.equal(create({ codProd: null }).codProd, null)
    assert.throws(() => create({ codProd: 0 }), /invalid product code/)
    assert.throws(() => create({ codProd: '' }), /invalid product code/)
})

test('quem não tem a permissão de valor não consegue informar um', () => {
    assert.equal(create({ value: 999 }, []).value, 0)
})
