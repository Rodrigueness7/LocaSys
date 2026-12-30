const Branch = require('../model/Branch')
const Sector = require('../model/Sector')
const Profile = require('../model/Profile')
const Permission = require('../model/Permission')
const Profile_permission = require('../model/Profile_permission')
const User = require('../model/User')
const Users_sectors = require('../model/Users_sectors')
const Situation = require('../model/Situation')
const branch = require('../config/branch.json')
const sector = require('../config/sector.json')
const profile = require('../config/profile.json')
const permission = require('../config/permission.json')
const user = require('../config/user.json')
const situation = require('../config/situation.json')
const { profile_permission } = require('../config/profile_permission')
const sequelize = require('../database/db')
const { dbMigrate } = require('../config/dbMigrate')
const { cryptPassword } = require('../constant/crypt')


async function sendConfiguration() {
  try {
    const tables =
      (await sequelize.getQueryInterface().showAllTables()).length === 0

    if (tables) {
      await dbMigrate()
    }

    setTimeout(async () => {

      if ((await Branch.count()) === 0) {
        await Branch.create(branch)
      }

      if ((await Sector.count()) === 0) {
        await Sector.create(sector)
      }

      
      await Profile.bulkCreate(profile, {
        ignoreDuplicates: true
      })

      
      await Permission.bulkCreate(permission, {
        ignoreDuplicates: true
      })

      
      if ((await Profile_permission.count()) === 0) {
        await Profile_permission.bulkCreate(profile_permission())
      }

      if ((await User.count()) === 0) {
        user.password = await cryptPassword(user.password)
        const newUser = await User.create(user)
        await Users_sectors.create({ idUser: newUser.idUser, idSector: user.idSector })
      }

      if ((await Situation.count()) === 0) {
        await Situation.bulkCreate(situation, {
          ignoreDuplicates: true
        })
      }

    }, 5000)

  } catch (error) {
    console.log(error.message)
  }
}


module.exports = { sendConfiguration }