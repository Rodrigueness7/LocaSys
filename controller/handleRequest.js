// Evita repetir o mesmo try/catch em cada função dos controllers
const handleRequest = (action, status = 200) => async (req, res) => {
    try {
        const body = await action(req)
        res.status(status).json(body)
    } catch (error) {
        res.status(400).json({ errorMessage: error.message })
    }
}

module.exports = { handleRequest }
