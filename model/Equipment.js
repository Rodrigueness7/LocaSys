const db = require('../database/db')
const { Sequelize } = require('sequelize')
const User = require('./User')
const Branch = require('./Branch')
const Sector = require('./Sector')
const Supplier = require('./Supplier')
const TypeEquipment = require('./TypeEquipment')
const Situation = require('./Situation')

const Equipment = db.define('Equipments', {
  idEquipment: {
    allowNull: false,
    autoIncrement: true,
    primaryKey: true,
    type: Sequelize.INTEGER
  },
  codProd: {
    allowNull: true,
    type: Sequelize.INTEGER
  },
  equipment: {
    type: Sequelize.STRING(80),
    allowNull: false
  },
  idTypeEquipment: {
    type: Sequelize.INTEGER,
    allowNull: false,
    references: {
      model: 'TypeEquipments',
      key: 'idTypeEquipment'
    }
  },
  idUser: {
    type: Sequelize.INTEGER,
    allowNull: true,
    references: {
      model: 'Users',
      key: 'idUser'
    }
  },
  value: {
    type: Sequelize.DECIMAL(13, 2),
    allowNull: false
  },
  idBranch: {
    type: Sequelize.INTEGER,
    allowNull: false,
    references: {
      model: 'Branches',
      key: 'idBranch'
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
  idSupplier: {
    type: Sequelize.INTEGER,
    allowNull: false,
    references: {
      model: 'Suppliers',
      key: 'idSupplier'
    }
  },
  entryDate: {
    type: Sequelize.DATE,
    allowNull: false
  },
  idSituation: {
    type: Sequelize.INTEGER,
    allowNull: true,
    references: {
      model: 'Situations',
      key: 'idSituation'
    }
  },
  dtSituation: {
    type: Sequelize.DATE,
    allowNull: true
  },
  returnDate: {
    type: Sequelize.DATE,
    allowNull: true
  },
  deletedAt: {
    type: Sequelize.DATE,
    allowNull: true
  }

})

Equipment.belongsTo(User, { foreignKey: 'idUser' })
Equipment.belongsTo(Branch, { foreignKey: 'idBranch' })
Equipment.belongsTo(Sector, { foreignKey: 'idSector' })
Equipment.belongsTo(Supplier, { foreignKey: 'idSupplier' })
Equipment.belongsTo(TypeEquipment, { foreignKey: 'idTypeEquipment' })
Equipment.belongsTo(Situation, { foreignKey: 'idSituation' })

module.exports = Equipment
