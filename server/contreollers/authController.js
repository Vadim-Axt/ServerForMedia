const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const db = require('../config/db')
const {generateGuestUsername} = require('../utils/guestUtils')

const generateToken = (user) => {
    return jwt.sign({
        id: user.id,
        username: user.username,
        is_guest: user.is_guest
    },
    process.env.JWT_SECRET,
    {expiresIn: '30d'}
    )
}

exports.guestLogin = async (req, res) => {
    try {
        const { username } = req.body
        const guestName = await generateGuestUsername(username)

        const result = await db.query('INSERT INTO users (username, is_guest) VALUES ($1, TRUE) RETURING id, username, is_guest', 
            [guestName]
        )
        const user = result.rows[0]
        const token = generateToken(user)

        res.json({token, user})

    } catch (err) {
        console.error(err)
        res.staus(500).json({message: 'Ошибка при создании гостевой сессии'})
    }
};

exports.register = async (req, res) => {
    try {
        const {username, password} = req.body
        if(!username || !password) {
            return res.status(400).json({message: "Заполните логин и пароль"})
        }

        const hash = await bcrypt.hash(password, 10);
        const result = await db.query(
            'INSERT INTO users (username, password_hash, is_guest) VALUES ($1, $2, FALSE) RETURNING id, username, is_guest',
            [username, password]
        )

        const user = result.rows[0]
        const token = generateToken(user)
        
        res.json({token, user})
    } catch (err) {
        if(err.code === '23505') {
            return res.status(400).json({message: 'Пользователь с таким именем уже существует'})
        }
        res.status(500).json("Ошбка регистрации")
    }
}

exports.login = async (req, res) => {
    try {
        const {username, password} = req.body;
        const result = await db.query('SELECT * FROM users WHERE username = $1 AND is_guest = FALSE', [username])

        if(result.rows.length === 0) {
            return  res.status(400).json({message: 'Невреный логин или пароль'})
        }

        const user = result.rows[0]
        const valid = await bcrypt.compare(password, user.password_hash)
        if(!valid) {
            return res.status(400).json({message: "Неверный логин или пароль"})
        }
        
        const token = generateToken(user);
        res.json({
            token, 
            user: {id: user.id, username: user.username, is_guest: user.is_guest}
        })
    } catch (err) {
        res.status(500).json({message: 'Ошибка входа'})
    }
}