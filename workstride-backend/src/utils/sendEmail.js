// src/utils/sendEmail.js
const nodemailer = require('nodemailer');
const config = require('../../config');

const transporter = nodemailer.createTransport({
    service: 'Gmail', // you can use any smtp provider
    auth: {
        user: config.EMAIL_USER,
        pass: config.EMAIL_PASS
    }
});

// Simple send
async function sendEmail(to, subject, text, html) {
    try {
        const info = await transporter.sendMail({
            from: config.EMAIL_FROM,
            to,
            subject,
            text: text || html,
            html: html || text
        });
        return { success: true, info };
    } catch (err) {
        console.error('Send email error:', err);
        return { success: false, error: err.message || err };
    }
}

module.exports = sendEmail;
