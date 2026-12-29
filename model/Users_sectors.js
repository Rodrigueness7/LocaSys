const db = require('../database/db')
const {Sequelize} = require('sequelize')
const User = require('./User')
const Sector = require('./Sector')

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

Users_sectors.belongsTo(User, { foreignKey: 'idUser' })
Users_sectors.belongsTo(Sector, { foreignKey: 'idSector' })

module.exports = Users_sectors
