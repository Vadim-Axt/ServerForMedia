const crypto = require('crypto');
const db = require('../config/db')

async function generateGuestUsername(requestName) {
    if (requestName && requestName.trim() !== '') {
        const res = await db.query("SELECT id FROM users WHERE username = $1", [requestName.trim()])
        if(res.rows.length === 0) return requestName.trim()
    }   

    let isUnique = false
    let finalUsername = ''

    while(!isUnique) {
        const randomHash = crypto.randomBytes(3).toString('hex')
        finalUsername = `user_${randomHash}`
        const res = await db.query('SELECT id FROM users WHERE username = $1', [finalUsername])
        if(res.rows.length === 0 ) isUnique = true;
    }
}

module.exports = {generateGuestUsername}