const Situation = require('../model/Situation')

const findAll = () => Situation.findAll({ attributes: ['idSituation', 'situation'] })

const findById = (idSituation) => Situation.findOne({ where: { idSituation } })

module.exports = { findAll, findById }
