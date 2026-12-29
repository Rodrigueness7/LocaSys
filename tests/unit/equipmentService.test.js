const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { stubModel, savedItem, argumentsOf, stubTransaction } = require('../support/unit')
const { EQUIPMENT_VALUE } = require('../../constant/permissionIds')
const Equipment = require('../../model/Equipment')
const EquipmentHistory = require('../../model/EquipmentHistory')
const logService = require('../../service/logService')
const equipmentService = require('../../service/equipmentService')

const admin = { idUser: 7, permission: [EQUIPMENT_VALUE] }
const withoutValue = { idUser: 8, permission: [] }
const data = {
    codProd: 100, equipment: 'Dell', idTypeEquipment: 1, value: 10.5, idBranch: 1,
    idUser: 2, idSector: 2, idSupplier: 1, entryDate: '2026-01-31', idSituation: 1
}
let current, equipments, histories, log

beforeEach(() => {
    current = savedItem({ idEquipment: 1, codProd: 100, value: 50 })
    equipments = stubModel(Equipment, { found: current })
    histories = stubModel(EquipmentHistory)
    stubTransaction()
    log = mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

const createWith = async (changes, user = admin) => {
    await equipmentService.create({ ...data, ...changes }, user)
    return argumentsOf(equipments.create, equipments.create.mock.callCount() - 1)[0]
}

test('cadastra o equipamento e registra quem fez', async () => {
    const { dtSituation, ...saved } = await createWith({})
    assert.deepEqual(saved, { ...data, returnDate: null, deletedAt: null })
    assert.ok(dtSituation)
    assert.deepEqual(argumentsOf(log), [{ action: 'Adicionado', description: 'Adicionado Código 100', idUser: 7 }])
})

test('exige nome, tipo, filial, fornecedor, data de entrada e valor', async () => {
    for (const field of ['equipment', 'idTypeEquipment', 'idBranch', 'idSupplier', 'entryDate', 'value']) {
        await assert.rejects(createWith({ [field]: '' }), /invalid/i, field)
    }
})

test('aceita datas nos formatos dia/mês/ano e ano-mês-dia', async () => {
    assert.equal((await createWith({ entryDate: '31/01/2026' })).entryDate, '2026-01-31')
    assert.equal((await createWith({ returnDate: '28/02/2026' })).returnDate, '2026-02-28')
    await assert.rejects(createWith({ entryDate: 'texto' }))
})

test('usuário, setor e situação vazios viram nulos', async () => {
    const saved = await createWith({ idUser: '', idSector: '', idSituation: '' })
    assert.deepEqual([saved.idUser, saved.idSector, saved.idSituation], [null, null, null])
})

test('código pode ser nulo em vários equipamentos, mas não zero nem vazio', async () => {
    assert.equal((await createWith({ codProd: null })).codProd, null)
    assert.equal(equipments.findOne.mock.callCount(), 0)
    await assert.rejects(createWith({ codProd: 0 }), /invalid product code/)
    await assert.rejects(createWith({ codProd: '' }), /invalid product code/)
})

test('não aceita código de outro equipamento', async () => {
    stubModel(Equipment, { found: current, repeated: {} })
    await assert.rejects(equipmentService.create(data, admin), /Exist already equipment/)
    await assert.rejects(equipmentService.update(1, data, admin), /registered: \(100\)/)
    assert.equal(current.update.mock.callCount(), 0)
})

test('quem não tem a permissão de valor não vê, não informa e não apaga o valor', async () => {
    assert.equal((await createWith({ value: 999 }, withoutValue)).value, 0)

    await equipmentService.update(1, { ...data, value: 999 }, withoutValue)
    assert.equal(current.value, 50)

    const item = { idEquipment: 1, value: 50 }
    const saved = { ...item, get: () => item }
    stubModel(Equipment, { found: saved, list: [saved] })
    assert.deepEqual(await equipmentService.findAll(withoutValue), [{ idEquipment: 1 }])
    assert.deepEqual(await equipmentService.find({}, withoutValue), [{ idEquipment: 1 }])
    assert.deepEqual(await equipmentService.findById(1, withoutValue), { idEquipment: 1 })
    assert.equal((await equipmentService.findAll(admin))[0].value, 50)
    assert.equal((await equipmentService.findById(1, admin)).value, 50)
})

test('transferir muda só o local, o usuário, o tipo e a situação', async () => {
    await equipmentService.transfer(1, { idBranch: 2, idUser: 3, idSector: 4, idTypeEquipment: 5, idSituation: 1, value: 999 }, admin)
    assert.deepEqual(argumentsOf(current.update)[0], { idBranch: 2, idUser: 3, idSector: 4, idTypeEquipment: 5, idSituation: 1 })
    assert.equal(argumentsOf(log)[0].description, 'Transferido Código 100')
})

test('devolver grava a data e reativar a remove', async () => {
    Object.assign(current, { idUser: 5, idSector: 2 })
    await equipmentService.giveBack(1, { returnDate: '28/02/2026', idSituation: 5 }, admin)
    assert.deepEqual([current.returnDate, current.idSituation], ['2026-02-28', 5])
    assert.deepEqual([current.idUser, current.idSector], [null, null])

    Object.assign(current, { idUser: 5, idSector: 2 })
    await equipmentService.reactivate(1, { entryDate: '2026-03-01', idSituation: 4 }, admin)
    assert.deepEqual([current.returnDate, current.entryDate, current.idSituation], [null, '2026-03-01', 4])
    assert.deepEqual([current.idUser, current.idSector], [null, null])
})

test('reativar muda para a filial informada e, sem ela, mantém a atual', async () => {
    current.idBranch = 1
    await equipmentService.reactivate(1, { entryDate: '2026-03-01', idSituation: 4 }, admin)
    assert.equal(current.idBranch, 1)
    await equipmentService.reactivate(1, { entryDate: '2026-03-01', idBranch: 2, idSituation: 4 }, admin)
    assert.equal(current.idBranch, 2)
})

test('transferir grava histórico só quando muda filial, usuário ou setor', async () => {
    Object.assign(current, { idBranch: 1, idUser: 5, idSector: 2, idTypeEquipment: 1 })
    const place = { idBranch: 1, idUser: 5, idSector: 2, idSituation: 1 }

    await equipmentService.transfer(1, { ...place, idTypeEquipment: 9 }, admin)
    assert.equal(histories.create.mock.callCount(), 0)

    await equipmentService.transfer(1, { ...place, idTypeEquipment: 9, idUser: 6 }, admin)
    const [saved] = argumentsOf(histories.create)
    assert.deepEqual([saved.idEquipment, saved.idUser, saved.idSector, saved.idBranch, saved.value], [1, 6, 2, 1, 50])
})

test('inativar na transferência retira o usuário e o setor e grava no histórico', async () => {
    Object.assign(current, { idBranch: 1, idUser: 5, idSector: 2, idTypeEquipment: 1 })
    await equipmentService.transfer(1, { idBranch: 1, idUser: 5, idSector: 2, idTypeEquipment: 1, idSituation: 2 }, admin)

    assert.deepEqual([current.idUser, current.idSector, current.idBranch, current.idSituation], [null, null, 1, 2])
    const [saved] = argumentsOf(histories.create)
    assert.deepEqual([saved.idUser, saved.idSector, saved.idBranch], [null, null, 1])
})

test('recusa alteração feita com a tela desatualizada', async () => {
    current.updatedAt = new Date('2026-01-02T10:00:00Z')
    const updatedAt = '2026-01-02T09:00:00.000Z'
    const operations = [
        equipmentService.update(1, { ...data, updatedAt }, admin),
        equipmentService.giveBack(1, { updatedAt }, admin),
        equipmentService.reactivate(1, { entryDate: '2026-01-01', updatedAt }, admin),
        equipmentService.remove(1, { updatedAt }, admin)
    ]
    for (const operation of operations) await assert.rejects(operation, /foi alterado depois que você abriu a tela/)
    assert.equal(current.update.mock.callCount(), 0)

    await equipmentService.update(1, { ...data, updatedAt: '2026-01-02T10:00:00.000Z' }, admin)
    assert.equal(current.equipment, 'Dell')
})

test('equipamento inexistente devolve um erro claro em todas as operações', async () => {
    stubModel(Equipment)
    const operations = [
        equipmentService.update(9, data, admin),
        equipmentService.transfer(9, {}, admin),
        equipmentService.giveBack(9, {}, admin),
        equipmentService.reactivate(9, { entryDate: '2026-01-01' }, admin),
        equipmentService.remove(9, {}, admin),
        equipmentService.findById(9, admin)
    ]
    for (const operation of operations) await assert.rejects(operation, /Equipment not found/)
})

test('não gera PDF sem equipamentos', async () => {
    await assert.rejects(equipmentService.exportPdf({}), /There is no data/)
})
