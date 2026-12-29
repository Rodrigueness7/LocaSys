const express = require('express')
const cors = require('cors')

const app = express()

app.use(cors(), express.urlencoded({extended: true}), express.json())

app.use(require('./routes/routeBranch'))
app.use(require('./routes/routeSector'))
app.use(require('./routes/routeProfile'))
app.use(require('./routes/routeUser'))
app.use(require('./routes/routeSupplier'))
app.use(require('./routes/routePermission'))
app.use(require('./routes/routeContact'))
app.use(require('./routes/routeLog'))
app.use(require('./routes/routeProfile_permission'))
app.use(require('./routes/routeEquipment'))
app.use(require('./routes/routeEquipmentHistory'))
app.use(require('./routes/routeUploadFile'))
app.use(require('./routes/routeEquipmentRental'))
app.use(require('./routes/routeTypeEquipment'))
app.use(require('./routes/routerSituation'))
app.use(require('./routes/routerUsers_sectors'))

module.exports = app
