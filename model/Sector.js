const db = require('../database/db')
const { Sequelize } = require('sequelize')
const Branch = require('../constant/tbBranch')

const Sector = db.define('Sectors', {
  idSector: {
    allowNull: false,
    autoIncrement: true,
    primaryKey: true,
    type: Sequelize.INTEGER
  },
  sector: {
    type: Sequelize.STRING(80),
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
  deletionDate: {
    type: Sequelize.DATE,
    allowNull: true
  }
})

Sector.belongsTo(Branch, { foreignKey: 'idBranch' })

module.exports = Sector
