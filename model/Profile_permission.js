const db = require('../database/db')
const { Sequelize } = require('sequelize')
const Permission = require('./Permission')
const Profile = require('./Profile')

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

Profile_permission.belongsTo(Profile, { foreignKey: 'idProfile' })
Profile_permission.belongsTo(Permission, { foreignKey: 'idPermission' })

module.exports = Profile_permission
