const db = require('../database/db')
const {Sequelize} = require('sequelize')
const tbUser = require('../constant/tbUser')
const tbSector = require('../constant/tbSector')

const Users_sectors = db.define('user_sectors', {
  idUserSector: {
    allowNull: false,
    autoIncrement: true,
    primaryKey: true,
    type: Sequelize.INTEGER
  },
  idUser: {
    type: Sequelize.INTEGER,
    allowNull: false
  },
  idSector: {
    type: Sequelize.INTEGER,
    allowNull: false
  },
  createdAt: {
    allowNull: false,
    type: Sequelize.DATE
  },
  updatedAt: {
    allowNull: false,
    type: Sequelize.DATE
  }
}, { tableName: 'users_sectors' })

Users_sectors.belongsTo(tbUser, { foreignKey: 'idUser' })
Users_sectors.belongsTo(tbSector, { foreignKey: 'idSector' })

module.exports = Users_sectors
