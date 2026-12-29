const { Op } = require('sequelize')
const Log = require('../model/Log')
const User = require('../model/User')
const { dateLocalTime, initConv, finishConv } = require('../constant/localTime')

const attributes = ['idLog', 'action', 'description', 'actionDate']
const withUser = { model: User, attributes: ['username'] }

// O log não pode desfazer nem impedir uma operação que já foi gravada
const register = async ({ action, description, idUser }) => {
    try {
        await Log.create({ action, description, idUser, actionDate: dateLocalTime() })
    } catch (error) {
        console.error('Log não registrado:', error.message)
    }
}

const findAll = () => Log.findAll({ attributes, include: withUser })

const find = ({ dateInit, dateFinish, action }) => Log.findAll({
    where: {
        action: { [Op.like]: action || '%' },
        actionDate: { [Op.gte]: initConv(dateInit), [Op.lte]: finishConv(dateFinish) }
    },
    attributes,
    include: withUser
})

module.exports = { register, findAll, find }
