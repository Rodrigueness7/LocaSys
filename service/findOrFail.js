const findOrFail = async (model, id, message, options) => {
    const item = await model.findByPk(id, options)

    if (!item) {
        throw new Error(message)
    }
    return item
}

module.exports = { findOrFail }
