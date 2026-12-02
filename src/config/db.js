
require("dotenv").config();

const mysql = require("mysql2/promise");

const requiredSettings = ["DB_HOST", "DB_USER", "DB_NAME"];
const missingSettings = requiredSettings.filter(name => !process.env[name]);

if (missingSettings.length) {
    throw new Error(`Missing MySQL settings: ${missingSettings.join(", ")}`);
}

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true,
    charset: "utf8mb4",
    timezone: "local"
});

module.exports = db;
