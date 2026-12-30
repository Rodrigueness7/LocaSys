const db = require('../database/db')
const {Sequelize} = require('sequelize')

const Permission = db.define('Permissions', {
    idPermission: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      permission: {
        type: Sequelize.STRING(45),
        allowNull: false
      },
      section: {
        type: Sequelize.STRING(80),
        allowNull: false
      },
})

module.exports = Permission
