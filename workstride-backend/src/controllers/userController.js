// src/controllers/userController.js
const db = require('../../db');
const bcrypt = require('bcryptjs');

async function listCompanyUsers(req, res) {
    try {
        const companyId = req.user.companyId;
        const [rows] = await db.execute('SELECT user_id, name, user_email, user_role, department, reports_to, created_at FROM users WHERE company_id = ?', [companyId]);
        res.json(rows);
    } catch (err) {
        console.error('listCompanyUsers', err);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
}

async function getSubordinates(req, res) {
    try {
        const companyId = req.user.companyId;
        const userId = req.user.id;
        const roleLower = (req.user.role || '').toLowerCase();
        const isCLevel = ['ceo', 'cto', 'cfo', 'coo'].includes(roleLower);

        if (isCLevel) {
            // C-Level can see all users
            const [rows] = await db.execute(
                'SELECT user_id, name, user_email, user_role, department FROM users WHERE company_id = ? AND user_id != ?',
                [companyId, userId]
            );
            return res.json(rows);
        }

        // For others, get only their direct and indirect subordinates
        const [rows] = await db.execute(
            'SELECT user_id, name, user_email, user_role, department, reports_to FROM users WHERE company_id = ?',
            [companyId]
        );

        // Build subordinate tree
        const subordinates = [];
        const findSubordinates = (managerId) => {
            rows.forEach(user => {
                if (user.reports_to === managerId && !subordinates.find(s => s.user_id === user.user_id)) {
                    subordinates.push(user);
                    findSubordinates(user.user_id); // Recursive for indirect reports
                }
            });
        };

        findSubordinates(userId);
        res.json(subordinates);

    } catch (err) {
        console.error('getSubordinates error:', err);
        res.status(500).json({ error: 'Failed to fetch subordinates' });
    }
}



async function createUser(req, res) {
    try {
        // Only CEO allowed — we check in frontend/backend by role field in req.user.role
        if (req.user.role !== 'CEO' && req.user.role !== 'ceo') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const { email, password, role, department, reports_to, name } = req.body;
        const companyId = req.user.companyId;
        if (!email || !password) return res.status(400).json({ error: 'email & password required' });

        const [exists] = await db.execute('SELECT user_id FROM users WHERE user_email = ? AND company_id = ?', [email, companyId]);
        if (exists.length > 0) return res.status(400).json({ error: 'Email exists in company' });

        const hashed = await bcrypt.hash(password, 10);
        const [result] = await db.execute('INSERT INTO users (company_id, name, user_email, user_password, user_role, department, reports_to) VALUES (?, ?, ?, ?, ?, ?, ?)', [companyId, name || email.split('@')[0], email, hashed, role || 'employee', department || null, reports_to || null]);

        res.status(201).json({ message: 'User created', userId: result.insertId });
    } catch (err) {
        console.error('createUser', err);
        res.status(500).json({ error: 'Failed to create user' });
    }
}

module.exports = { listCompanyUsers, createUser, getSubordinates };
