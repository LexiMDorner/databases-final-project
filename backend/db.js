const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env') })
const mysql = require('mysql2/promise')

let pool

async function getPool() {
    try {
        if (!pool) {
            pool = mysql.createPool({
                host: 'localhost',
                user: 'root',
                password: process.env.DB_PASSWORD,
                database: 'finalProject'
            });
        }

        return pool
    } catch (error) {
        console.log(`error getting sql pool ${error}`)
        throw error
    }
}

module.exports = { getPool }