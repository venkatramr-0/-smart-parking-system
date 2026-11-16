
const db = require("./src/config/db");

async function testConnection() {
    try {
        const connection = await db.getConnection();

        console.log("MySQL connected successfully!");

        const [rows] = await connection.query(
            "SELECT DATABASE() AS database_name"
        );

        console.log("Database:", rows[0].database_name);

        connection.release();
    } catch (error) {
        console.error("Database connection failed:", error.message);
    } finally {
        await db.end();
    }
}

testConnection();
