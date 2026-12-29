const db = require('../database/db')
const {Sequelize} = require('sequelize')
const tbProfile = require('../constant/tbProfile')

const User = db.define('Users', {
  idUser: {
    allowNull: false,
    autoIncrement: true,
    primaryKey: true,
    type: Sequelize.INTEGER
  },
  firstName: {
    type: Sequelize.STRING(20),
    allowNull: false
  },
  lastName: {
    type: Sequelize.STRING(20),
    allowNull: false
  },
  cpf: {
    type:Sequelize.STRING(11),
    allowNull:true
  },
  username: {
    type: Sequelize.STRING(80),
    allowNull: false
  },
  password: {
    type: Sequelize.STRING(80),
    allowNull: true
  },
  email: {
    type: Sequelize.STRING(50),
    allowNull: true
  },
  idProfile: {
    type: Sequelize.INTEGER,
    allowNull: false,
    references: {
      model: 'Profiles',
      key: 'idProfile'
    }
  },
  deletionDate: {
    type: Sequelize.DATE,
    allowNull: true
  }
})

User.belongsTo(tbProfile, {foreignKey: 'idProfile'})

module.exports = User
