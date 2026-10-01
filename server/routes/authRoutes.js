const router = require('express').Router()
const authController = require('../contreollers/authController')

router.post('/guest', authController.guestLogin)
router.post('/register', authController.register)
router.post('/login', authController.login)

module.exports = router;