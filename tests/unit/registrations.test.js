const { test } = require('node:test')
const assert = require('node:assert/strict')
require('../support/unit')
const Branch = require('../../model/Branch')
const Supplier = require('../../model/Supplier')
const Profile = require('../../model/Profile')
const TypeEquipment = require('../../model/TypeEquipment')
const EquipmentRental = require('../../model/EquipmentRental')

// Cada cadastro: dados válidos e campos que não podem faltar
const rental = { idBranch: 1, codProd: 100, proposal: 'P', description: 'Notebook', value: 10, initPeriod: '2026-01-01', finishPeriod: '2026-01-31' }
const supplier = { supplier: 'Fornecedor', CNPJ: '1', zipCode: '1', state: 'SP', city: 'Cidade' }
const registrations = [
    [Branch, { branch: 'Matriz', uniqueIdentifier: 1 }, ['branch', 'uniqueIdentifier']],
    [Supplier, supplier, ['supplier', 'CNPJ', 'zipCode', 'state', 'city']],
    [Profile, { profile: 'Gestor' }, ['profile']],
    [TypeEquipment, { typeEquipment: 'Notebook' }, ['typeEquipment']],
    [EquipmentRental, rental, ['idBranch', 'codProd', 'value', 'initPeriod', 'finishPeriod']]
]

for (const [Model, data, required] of registrations) {
    test(`${Model.name}: aceita dados válidos e exige ${required.join(', ')}`, () => {
        const saved = new Model(data)
        assert.equal(saved[required[0]], data[required[0]])

        for (const field of required) {
            assert.throws(() => new Model({ ...data, [field]: undefined }), /invalid/i, field)
        }
    })
}

test('filial sem CNPJ, razão social e matriz guarda esses campos como nulos', () => {
    const branch = new Branch({ branch: 'Matriz', uniqueIdentifier: 1, CNPJ: '', corporateName: '' })
    assert.deepEqual([branch.CNPJ, branch.corporateName, branch.headquarter], [null, null, null])
})

test('fornecedor recusa e-mail inválido e aceita sem e-mail', () => {
    assert.throws(() => new Supplier({ ...supplier, email: 'invalido' }), /Email is not valid/)
    assert.equal(new Supplier(supplier).email, null)
})

test('aluguel recusa código que não é número', () => {
    assert.throws(() => new EquipmentRental({ ...rental, codProd: 'ABC' }), /Invalid product code/)
})
