const { test } = require('node:test')
const assert = require('node:assert/strict')
require('../support/unit')
const Profile = require('../../model/Profile')
const EquipmentRental = require('../../model/EquipmentRental')

// Cada cadastro: dados válidos e campos que não podem faltar
const rental = { idBranch: 1, codProd: 100, proposal: 'P', description: 'Notebook', value: 10, initPeriod: '2026-01-01', finishPeriod: '2026-01-31' }
const registrations = [
    [Profile, { profile: 'Gestor' }, ['profile']],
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

test('aluguel recusa código que não é número', () => {
    assert.throws(() => new EquipmentRental({ ...rental, codProd: 'ABC' }), /Invalid product code/)
})
