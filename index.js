require('dotenv').config()
const readLine = require('readline')
const app = require('./app')
const { sendConfiguration } = require('./config/sendConfiguration')

app.listen(process.env.PORT, (error) => {
    try {
        if(error) {
            throw new Error('Server is not running')
        }
        
        console.log(`Server is running in port:${process.env.PORT}`)
        const rl = readLine.createInterface({
            input: process.stdin,
            output: process.stdout
        })
        rl.question('Runs as tables: S/Y ', (res) => {
            if(res === 'S' || res === 's' || res === 'Y' || res === 'y') {
                sendConfiguration()
            } else {
                console.log('command does not exist')
            } 
            rl.close()
        })

        
    } catch (error) {
        console.log(error.message)
    }
})
