const { Op } = require('sequelize')
const tbSector = require('../constant/tbSector')
const tbProfile = require('../constant/tbProfile')
const tbEquipment = require('../constant/tbEquipment')
const Profile_permission = require('../model/Profile_permission')
const jwt = require('jsonwebtoken')
const AddLog = require('../constant/addLog')
const { DecryptToken } = require('../constant/decodeToken')
const tbUser = require('../constant/tbUser')
const { cryptPassword, checkPassword } = require('../constant/crypt')

class User {
    idUser
    firstName
    lastName
    cpf
    username
    password
    confirmationPassword
    email
    confirmationEmail
    idSector
    idProfile
    deletionDate

    constructor(data, req) {
        this._idUser = data.idUser
        this._firstName = data.firstName
        this._lastName = data.lastName
        this._cpf = data.cpf
        this._username = data.username
        this._password = (DecryptToken(req).permission.find(itens => itens == 14) === undefined) ? null : data.password
        this._confirmationPassword = (DecryptToken(req).permission.find(itens => itens == 14) === undefined) ? null : data.confirmationPassword
        this._email = data.email
        this._confirmationEmail = data.confirmationEmail
        this._idSector = data.idSector
        this._idProfile = data.idProfile
        this._deletionDate = data.deletetionDate
    }

    get _idUser() {
        return this.idUser
    }

    set _idUser(value) {
        if (value == undefined) {
            return this.idUser = 0
        }
        return this.idUser = value
    }

    get _firstName() {
        return this.firstName
    }

    set _firstName(value) {
        if (value == undefined || value == '') {
            throw new Error('Invalid First Name')
        }
        return this.firstName = value
    }

    get _lastName() {
        return this.lastName
    }

    set _lastName(value) {
        if (value == undefined || value == '') {
            throw new Error('Invalid Last Name')
        }
        return this.lastName = value
    }

    get _cpf() {
        return this.cpf
    }

    set _cpf(value) {
        if (value == undefined) {
            throw new Error('Invalid cpf')
        }
        return this.cpf = value
    }

    get _username() {
        return this.username
    }

    set _username(value) {
        if (value == undefined || value == '') {
            throw new Error('Invalid User')
        }
        return this.username = value
    }

    get _password() {
        return this.password
    }


    set _password(value) {
        if (value == undefined || value == '') {
            return this.password = null
        }

        if (value.length < 8) {
            throw new Error('Our password must be at least 8 characters')
        }
        if (value.search(/[a-z]/i) < 0) {
            throw new Error("Your password must contain at least one letter.");
        }
        if (value.search(/[0-9]/) < 0) {
            throw new Error("Your password must contain at least one digit.");
        }
        if (value.search(/^(?=.*[~`´!@#$%^&*()--+={}\[\]|\\:;"'<>,.?/_₹]).*$/) < 0) {
            throw new Error('Your password must contain at least one Special symbol')
        }
        return this.password = value
    }

    get _confirmationPassword() {
        return this.confirmationPassword
    }

    set _confirmationPassword(value) {
        if(this._password == null) {
            return this.confirmationPassword = null
        }

        if (value !== this._password) {
            throw new Error('Password do not match')
        }
        return this.confirmationPassword = value
    }

    get _email() {
        return this.email
    }

    set _email(value) {
        if(value == undefined || value == '') {
            return this.email = null
        }

        if (!value.match(/^[a-zA-Z0-9_.+]*[a-zA-Z][a-zA-Z0-9_.+]*@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/)) {
            throw new Error('Email is not valid')
        }
        return this.email = value
    }

    get _confirmationEmail() {
        return this.confirmationEmail
    }

    set _confirmationEmail(value) {
        if(this._email == null) {
            return this.confirmationEmail = null
        }
    
        if (value !== this._email) {
            throw new Error('Email do not match')
        }
        return this.confirmationEmail = value
    }

    get _idSector() {
        return this.idSector
    }

    set _idSector(value) {
        if (value == undefined || value == '') {
            throw new Error('Invalid Sector id')
        }
        return this.idSector = value
    }

    get _idProfile() {
        return this.idProfile
    }

    set _idProfile(value) {
        if (value == undefined || value == '') {
            throw new Error('Invalid Profile id')
        }
        return this.idProfile = value
    }

    get _deletionDate() {
        return this.deletionDate
    }

    set _deletionDate(value) {
        if (value == undefined || value == '') {
            return this.deletionDate = null
        }
        return this.deletionDate = value
    }

    async insert(data, username, email, res, req) {
        const existUser = await tbUser.findOne({ where: { [Op.or]: [{ username }, { email }] } })
        if (existUser) {
            throw new Error('Username or email already registered')
        }
        
        data.password == null? data.password : data.password = await cryptPassword(data.password)
        await tbUser.create(data)
        AddLog.CreateLog(data.username, 'Adicionado', 'Adicionado usuário', req)

        res.status(201).json({ successMessage: 'Add successfully' })
    }

    static async selectId(req, res) {
        await tbUser.findByPk(req.params.id, {
            attributes: ['idUser', 'username', 'firstName', 'lastName',
                'cpf', 'email', 'password'], include: [{ model: tbSector, attributes: ['idSector','sector'] }, { model: tbProfile, attributes: ['profile'] }]
        }).then(
            idUser => {
                if (DecryptToken(req).permission.find(itens => itens == 14) === undefined) {
                    delete idUser.dataValues.password
                }
                res.status(200).json(idUser.dataValues)
            }
        )
    }

    static async selectAll(res, req) {

        const result = (await tbUser.findAll({
            attributes: ['idUser', 'username', 'firstName', 'lastName',
                'cpf', 'email', 'password', 'deletionDate'],
            include: [{ model: tbSector, attributes: ['idSector','sector'] }, { model: tbProfile, attributes: ['idProfile','profile'] }], where: { deletionDate: null }
        })).map(
            allUser => allUser.dataValues
        )
        if (DecryptToken(req).permission.find(itens => itens == 14) === undefined) {
            result.map(itens => {
                delete itens.password
            })
        }

        res.status(200).json(result)
    }

    static async select(data, res) {

        let username = data.username ? data.username : '%'
        let firstName = data.firstName ? data.firstName : '%'
        let lastName = data.lastName ? data.lastName : '%'
        let email = data.email ? data.email : '%'

        const result = (await tbUser.findAll({
            where: {
                [Op.and]: [{ username: { [Op.like]: username } },
                { firstName: { [Op.like]: firstName } }, { lastName: { [Op.like]: lastName } }, { email: { [Op.like]: email } }]
            },
            attributes: ['idUser', 'username', 'firstName', 'lastName', 'cpf', 'email'],
            include: [{ model: tbSector, attributes: ['sector'] }, { model: tbProfile, attributes: ['profile'] }]
        })).map(
            users => users.dataValues
        )
        res.status(200).json(result)
    }

    static async login(username, password, res) {

        if (password.length < 8) {
            throw new Error('our password must be at least 8 characters')
        }
        if (password.search(/[a-z]/i) < 0) {
            throw new Error("Your password must contain at least one letter.");
        }
        if (password.search(/[0-9]/) < 0) {
            throw new Error("Your password must contain at least one digit.");
        }
        if (password.search(/^(?=.*[~`´!@#$%^&*()--+={}\[\]|\\:;"'<>,.?/_₹]).*$/) < 0) {
            throw new Error('Your password must contain at least one Special symbol')
        }

    
        const existUser = await tbUser.findOne({ where: { username: username } })

        // Mesma mensagem para usuário inexistente, inativado, sem senha ou senha errada
        const canLogin = existUser && existUser.deletionDate === null && existUser.password

        if (!canLogin || !(await checkPassword(password, existUser.password))) {
            throw new Error('Username or password invalid')
        }
        let idUser = existUser.dataValues.idUser
        let user = existUser.dataValues.username
        let idProfile = existUser.dataValues.idProfile
        let permission = (await Profile_permission.selectSection(idProfile)).map(itens => itens.dataValues.idPermission)

        const token = jwt.sign({ idUser, user, idProfile, permission }, process.env.secret_key, { expiresIn: '24h' })

        res.status(200).json({ successMessage: 'Logged in user', token })

    }

    async update(data, req, res) {
        const existEquipmentUser = await tbEquipment.findOne({ where: { idUser: req.params.id } })
        const alterUser = await tbUser.findByPk(req.params.id)
        const existUser = await tbUser.findAll({ where: { [Op.or]: [{[Op.and]: [{username: data.username}, {username: {[Op.ne]: null}}]}, {[Op.and]: [{email: data.email}, {email: {[Op.ne]: null}}]}]}, attributes: ['idUser', 'username']})

        if (existUser.find(value => value.dataValues.idUser != req.params.id)) {
            throw new Error('Exist already users registered:' + ' (' + (existUser.filter(value => value.dataValues.idUser != req.params.id)
                .map(value => value.dataValues.username).join(', ').concat(') ')))
        }

        let password = data.password == null? data.password : await cryptPassword(data.password)

        alterUser.firstName = existEquipmentUser ? alterUser.dataValues.firstName : data.firstName
        alterUser.lastName = existEquipmentUser ? alterUser.dataValues.lastName : data.lastName
        alterUser.cpf = data.cpf
        alterUser.username = existEquipmentUser ? alterUser.dataValues.username : data.username
        if(data.password != "" && data.password != undefined) {
            alterUser.password = (DecryptToken(req).permission.find(itens => itens == 14) === undefined) ? null : password
        }
        alterUser.email = data.email
        alterUser.idSector = existEquipmentUser ? alterUser.dataValues.idSector : data.idSector
        alterUser.idProfile = data.idProfile

        await alterUser.save()
        AddLog.CreateLog(data.username, 'Atualizado', 'Atualizado usuário', req)

        if (existEquipmentUser) {
            res.status(200).json({ successMessageObs: 'Updated with success, but was only updated Cpf, E-mail and Profile, since exist registered of equipments for this user' })
        } else {
            res.status(200).json({ successMessage: 'Update with successfully' })
        }
    }

    static async inactivate(req, data, res) {
        const dataUser = await tbUser.findByPk(req.params.id)

        if (!dataUser) {
            throw new Error('User not found')
        }

        dataUser.deletionDate = new Date(data.split('/').reverse().join('-')).toISOString().split('T')[0]

        await dataUser.save()
        AddLog.CreateLog(dataUser.dataValues.username, 'Deletado', 'Deletado usuário', req)
        res.status(200).json({ successMessage: 'Successfully inactivated' })
    }

}

module.exports = User