const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

pool.on('connect', () => {
  console.log('PostgreSQL: успешное подключение к пулу');
});

pool.on('error', (err) => {
  console.error('PostgreSQL: неожиданная ошибка', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};