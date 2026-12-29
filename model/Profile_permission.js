const db = require('../database/db')
const { Sequelize } = require('sequelize')
const tbPermission = require('../constant/tbPermission')
const tbProfile = require('../constant/tbProfile')

const Profile_permission = db.define('Profile_permissions', {
  idProfile_permission: {
    allowNull: false,
    autoIncrement: true,
    primaryKey: true,
    type: Sequelize.INTEGER
  },
  idProfile: {
    type: Sequelize.INTEGER,
    allowNull: false,
    references: {
      model: 'Profiles',
      key: 'idProfile'
    }
  },
  idPermission: {
    type: Sequelize.INTEGER,
    allowNull: false,
    references: {
      model: 'Permissions',
      key: 'idPermission'
    }
  },
  allow: {
    allowNull: false,
    type: Sequelize.BOOLEAN
  },
})

Profile_permission.belongsTo(tbProfile, { foreignKey: 'idProfile' })
Profile_permission.belongsTo(tbPermission, { foreignKey: 'idPermission' })

module.exports = Profile_permission
