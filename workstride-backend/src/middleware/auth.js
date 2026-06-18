// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const config = require('../../config');
const db = require('../../db');

async function verifyToken(req, res, next) {
    try {
        const header = req.headers['authorization'];
        if (!header) return res.status(401).json({ error: 'No token provided' });

        const token = header.startsWith('Bearer ') ? header.slice(7) : header;
        const decoded = jwt.verify(token, config.JWT_SECRET);

        // Fetch latest user info - removed is_active and role_id if they don't exist
        const [rows] = await db.execute(
            'SELECT user_id, user_email, user_role, company_id, department FROM users WHERE user_id = ?',
            [decoded.userId]
        );

        if (rows.length === 0) return res.status(401).json({ error: 'Invalid token: user not found' });

        const user = rows[0];
        req.user = {
            id: user.user_id,
            email: user.user_email,
            role: user.user_role,
            companyId: user.company_id,
            department: user.department
        };
        next();
    } catch (err) {
        console.error('Auth error:', err);
        if (err.name === 'TokenExpiredError') return res.status(401).json({ error: 'Token expired' });
        return res.status(401).json({ error: 'Invalid token' });
    }
}

module.exports = verifyToken;