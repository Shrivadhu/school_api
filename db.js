// db.js
const mysql = require('mysql2/promise');  // using promise-based mysql2

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',               // your mysql username
  password: 'cobi',  // your mysql password
  database: 'school_management',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;
