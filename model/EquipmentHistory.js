const db = require('../database/db')
const {Sequelize} = require('sequelize')
const Equipment = require('./Equipment')
const User = require('./User')
const Sector = require('./Sector')
const Branch = require('./Branch')

const EquipmentHistory = db.define('equipmentHistorys', {
    idEquipmentHistory: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      idEquipment: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Equipments',
          key: 'idEquipment'
        }
      },
      reason: {
        type: Sequelize.STRING,
        allowNull: true
      },
      idUser: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'idUser'
        }
      },
      idSector: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Sectors',
          key: 'idSector'
        }
      },
      idBranch: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Branches',
          key: 'idBranch'
        }
      },
      value: {
        type: Sequelize.DECIMAL(13,2),
        allowNull: false,
      },
      entryDate: {
        type: Sequelize.DATE,
        allowNull: false
      },
      returnDate: {
        type: Sequelize.DATE,
        allowNull: true
      }
})

EquipmentHistory.belongsTo(Equipment, {foreignKey: 'idEquipment'})
EquipmentHistory.belongsTo(User, {foreignKey: 'idUser'})
EquipmentHistory.belongsTo(Sector, {foreignKey: 'idSector'})
EquipmentHistory.belongsTo(Branch, {foreignKey: 'idBranch'})

module.exports = EquipmentHistory
