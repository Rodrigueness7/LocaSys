const { test, mock, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { Op } = require('sequelize')
const { stubModel, savedItem, argumentsOf } = require('../support/unit')
const Contact = require('../../model/Contact')
const logService = require('../../service/logService')
const contactService = require('../../service/contactService')

const data = { contact: 'Zé', idSupplier: 1 }
let current, contacts

beforeEach(() => {
    current = savedItem({ idContact: 1, contact: 'Zé' })
    contacts = stubModel(Contact, { found: current })
    mock.method(logService, 'register', async () => {})
})
afterEach(() => mock.restoreAll())

test('guarda telefone e celular separados', async () => {
    await contactService.create({ ...data, telephone: '1111', cellPhone: '2222' }, 7)
    const [saved] = argumentsOf(contacts.create)
    assert.deepEqual([saved.telephone, saved.cellPhone, saved.email], ['1111', '2222', null])
})

test('exige nome e fornecedor, e recusa e-mail inválido', async () => {
    await assert.rejects(contactService.create({ idSupplier: 1 }), /Invalid contact/)
    await assert.rejects(contactService.create({ contact: 'Zé' }), /Invalid Supplier id/)
    await assert.rejects(contactService.create({ ...data, email: 'invalido' }), /Email is not valid/)
})

test('contatos sem e-mail não são considerados repetidos entre si', async () => {
    await contactService.create(data, 7)
    assert.deepEqual(argumentsOf(contacts.findAll)[0].where[Op.or], [{ contact: 'Zé' }])

    stubModel(Contact, { found: current, list: [{ contact: 'Zé' }] })
    await assert.rejects(contactService.create(data), /exist already contact/)
    await assert.rejects(contactService.update(1, data), /registered: \(Zé\)/)
})

test('atualiza e inativa', async () => {
    await contactService.update(1, { ...data, state: 'SP' }, 7)
    await contactService.inactivate(1, '29/12/2026', 7)
    assert.deepEqual([current.state, current.deletionDate], ['SP', '2026-12-29'])
})
