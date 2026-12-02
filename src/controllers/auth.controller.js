
const bcrypt = require("bcryptjs");
const db = require("../config/db");

// USER REGISTRATION
exports.register = async (req, res, next) => {
    try {
        const { full_name, email, password, phone } = req.body;

        if (typeof full_name !== "string" || typeof email !== "string" || typeof password !== "string" || !full_name.trim() || !email.trim() || !password) {
            return res.status(400).json({
                message: "Name, email and password are required."
            });
        }

        if (full_name.trim().length > 100 || email.trim().length > 150 || (phone && (typeof phone !== "string" || phone.trim().length > 20))) {
            return res.status(400).json({ message: "Name or phone number is too long." });
        }

        if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Enter a valid email address."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await db.execute(
            `INSERT INTO users
            (full_name, email, password_hash, phone)
            VALUES (?, ?, ?, ?)`,
            [
                full_name.trim(),
                normalizedEmail,
                passwordHash,
                phone?.trim() || null
            ]
        );

        res.status(201).json({
            message: "Registration successful. Please log in."
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }
        next(error);
    }
};


// USER LOGIN
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const [users] = await db.execute(
            `SELECT user_id, full_name, email,
                    password_hash, role, is_active
             FROM users
             WHERE email = ?`,
            [email.trim().toLowerCase()]
        );

        const user = users[0];

        if (!user || !user.is_active ||
            !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        await new Promise((resolve, reject) => {
            req.session.regenerate(error => {
                if (error) reject(error);
                else resolve();
            });
        });

        req.session.user = {
            user_id: user.user_id,
            full_name: user.full_name,
            email: user.email,
            role: user.role
        };

        await new Promise((resolve, reject) => {
            req.session.save(error => {
                if (error) reject(error);
                else resolve();
            });
        });

        res.json({
            message: "Login successful.",
            user: req.session.user
        });

    } catch (error) {
        next(error);
    }
};


// USER LOGOUT
exports.logout = async (req, res, next) => {
    try {
        await new Promise((resolve, reject) => {
            req.session.destroy(error => {
                if (error) reject(error);
                else resolve();
            });
        });

        res.clearCookie("smartparking.sid");

        res.json({
            message: "Logged out successfully."
        });

    } catch (error) {
        next(error);
    }
};


// GET LOGGED-IN USER
exports.me = (req, res) => {
    res.json({
        user: req.session.user
    });
};
