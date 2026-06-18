// src/controllers/authController.js
const db = require('../../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const sendEmail = require('../utils/sendEmail');

async function sendOtp(req, res) {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: 'Email required' });

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min
        // Insert into otps table (user_id nullable until registered)
        await db.execute('INSERT INTO otps (email, otp_code, expires_at) VALUES (?, ?, ?)', [email, otp, expiresAt]);

        // send email
        const html = `<p>Your Workstride OTP is <b>${otp}</b>. It will expire in 5 minutes.</p>`;
        const sent = await sendEmail(email, 'Workstride OTP', `OTP: ${otp}`, html);

        if (!sent.success) {
            return res.status(500).json({ error: 'Failed to send OTP (email error)' });
        }

        // For dev/testing also return otp (REMOVE in production)
        return res.json({ message: 'OTP sent', otp });
    } catch (err) {
        console.error('sendOtp', err);
        return res.status(500).json({ error: 'Failed to generate OTP' });
    }
}

async function verifyOtp(req, res) {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) return res.status(400).json({ error: 'Email and OTP required' });

        const [rows] = await db.execute(
            'SELECT otp_id, expires_at, is_used FROM otps WHERE email = ? AND otp_code = ? ORDER BY created_at DESC LIMIT 1',
            [email, otp]
        );

        if (rows.length === 0) return res.status(400).json({ error: 'Invalid OTP' });
        const row = rows[0];

        if (row.is_used) return res.status(400).json({ error: 'OTP already used' });
        if (new Date(row.expires_at) < new Date()) return res.status(400).json({ error: 'OTP expired' });

        // mark used
        await db.execute('UPDATE otps SET is_used = 1 WHERE otp_id = ?', [row.otp_id]);
        return res.json({ message: 'OTP verified' });
    } catch (err) {
        console.error('verifyOtp', err);
        return res.status(500).json({ error: 'OTP verification failed' });
    }
}

async function register(req, res) {
    try {
        const { companyName, email, password } = req.body;
        if (!companyName || !email || !password) return res.status(400).json({ error: 'companyName, email, password required' });

        // Check email not already registered
        const [existing] = await db.execute('SELECT user_id FROM users WHERE user_email = ?', [email]);
        if (existing.length > 0) return res.status(400).json({ error: 'Email already registered' });

        // create company + CEO inside transaction
        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();

            const [cRes] = await conn.execute('INSERT INTO companies (company_name) VALUES (?)', [companyName]);
            const companyId = cRes.insertId;

            const hashed = await bcrypt.hash(password, 10);
            const [uRes] = await conn.execute(
                'INSERT INTO users (company_id, name, user_email, user_password, user_role, department) VALUES (?, ?, ?, ?, ?, ?)',
                [companyId, email.split('@')[0], email, hashed, 'CEO', 'Executive']
            );
            const userId = uRes.insertId;

            await conn.commit();

            const token = jwt.sign({ userId, companyId, role: 'CEO' }, config.JWT_SECRET, { expiresIn: '24h' });

            return res.status(201).json({
                message: 'Registered',
                token,
                user: { id: userId, email, role: 'CEO', companyId }
            });
        } catch (err) {
            await conn.rollback();
            console.error('register transaction err', err);
            return res.status(500).json({ error: 'Registration failed' });
        } finally {
            conn.release();
        }
    } catch (err) {
        console.error('register', err);
        return res.status(500).json({ error: 'Registration failed' });
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body;
        const [rows] = await db.execute('SELECT * FROM users WHERE user_email = ?', [email]);
        if (rows.length === 0) return res.status(400).json({ error: 'Invalid email or password' });

        const user = rows[0];
        const match = await bcrypt.compare(password, user.user_password);
        if (!match) return res.status(400).json({ error: 'Invalid email or password' });

        const token = jwt.sign({ userId: user.user_id, companyId: user.company_id, role: user.user_role }, config.JWT_SECRET, { expiresIn: '24h' });

        return res.json({
            token,
            user: {
                id: user.user_id,
                email: user.user_email,
                role: user.user_role,
                companyId: user.company_id,
                department: user.department
            }
        });
    } catch (err) {
        console.error('login', err);
        return res.status(500).json({ error: 'Login failed' });
    }
}

module.exports = { sendOtp, verifyOtp, register, login };
