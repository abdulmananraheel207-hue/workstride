const db = require('../../db');


async function getMessages(req, res) {
    try {
        const { department } = req.query;
        const { companyId, role } = req.user;

        if (!department) {
            return res.status(400).json({ error: 'Department is required' });
        }

        // Check if user has access to this department
        const hasAccess = await checkDepartmentAccess(req.user, department);
        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied to this department chat' });
        }

        // SIMPLIFIED QUERY - removed JOIN with chat_attachments
        const [messages] = await db.execute(
            `SELECT 
                message_id,
                user_id,
                user_name,
                user_role,
                message,
                department,
                DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at
             FROM chat_messages 
             WHERE company_id = ? AND department = ? 
             ORDER BY created_at DESC 
             LIMIT 100`,
            [companyId, department]
        );

        // Return in chronological order (oldest first)
        res.json(messages.reverse());
    } catch (err) {
        console.error('getMessages error:', err);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
}


// In your chatController.js - SIMPLE FILE UPLOAD
async function sendMessage(req, res) {
    try {
        const { department, message, fileUrl, fileName } = req.body;
        const { id: userId, companyId, name: userName, role: userRole } = req.user;

        console.log('📨 Send message request:', { department, message, fileUrl, fileName });

        // Validate
        if (!department) {
            return res.status(400).json({ error: 'Department is required' });
        }

        if (!message?.trim() && !fileUrl) {
            return res.status(400).json({ error: 'Either message or file is required' });
        }

        let finalMessage = message?.trim() || '';

        // If file exists, add file reference
        if (fileUrl && fileName) {
            // Store file info in a way that's easy to parse
            finalMessage = finalMessage ?
                `${finalMessage} [FILE:${fileUrl}:${fileName}]` :
                `[FILE:${fileUrl}:${fileName}]`;
        }

        // Safe values
        const safeCompanyId = companyId !== undefined ? companyId : null;
        const safeUserId = userId !== undefined ? userId : null;
        const safeUserName = userName !== undefined ? userName : 'Unknown User';
        const safeUserRole = userRole !== undefined ? userRole : 'employee';
        const safeDepartment = department || 'General';

        // Check department access
        const hasAccess = await checkDepartmentAccess(req.user, department);
        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied to this department chat' });
        }

        // Insert message into database
        const [result] = await db.execute(
            `INSERT INTO chat_messages 
             (company_id, department, user_id, user_name, user_role, message) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [safeCompanyId, safeDepartment, safeUserId, safeUserName, safeUserRole, finalMessage]
        );

        const messageId = result.insertId;

        // Get the created message
        const [completeMessage] = await db.execute(
            `SELECT 
                message_id,
                user_id,
                user_name,
                user_role,
                message,
                department,
                DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at
             FROM chat_messages 
             WHERE message_id = ?`,
            [messageId]
        );

        console.log('✅ Message sent successfully');
        res.status(201).json(completeMessage[0]);

    } catch (err) {
        console.error('❌ sendMessage error:', err);
        res.status(500).json({ error: 'Failed to send message' });
    }
}
// Get user's allowed departments
async function getUserDepartments(req, res) {
    try {
        const { companyId, department: userDepartment, role } = req.user;

        if (role.toLowerCase() === 'ceo') {
            // CEO gets all departments
            const [departments] = await db.execute(
                `SELECT DISTINCT department FROM users WHERE company_id = ? AND department IS NOT NULL`,
                [companyId]
            );
            res.json(departments.map(d => d.department));
        } else {
            // Regular users only get their department
            res.json([userDepartment]);
        }
    } catch (err) {
        console.error('getUserDepartments error:', err);
        res.status(500).json({ error: 'Failed to fetch departments' });
    }
}

// Helper function to check department access
async function checkDepartmentAccess(user, requestedDepartment) {
    const { role, department: userDepartment } = user;

    // CEO has access to all departments
    if (role.toLowerCase() === 'ceo') {
        return true;
    }

    // Regular users only have access to their own department
    return userDepartment === requestedDepartment;
}


// Get unread message count for user
async function getUnreadCount(req, res) {
    try {
        const { companyId, id: userId, department: userDepartment, role } = req.user;

        console.log('🔍 getUnreadCount - User:', { userId, companyId, userDepartment, role });

        let totalUnread = 0;

        // 1. COUNT UNREAD DEPARTMENT MESSAGES
        let userDepartments = [];
        if (role.toLowerCase() === 'ceo') {
            // CEO gets all departments
            const [departments] = await db.execute(
                `SELECT DISTINCT department FROM users WHERE company_id = ? AND department IS NOT NULL`,
                [companyId]
            );
            userDepartments = departments.map(d => d.department);
        } else {
            // Regular users only get their department
            userDepartments = [userDepartment].filter(dept => dept);
        }

        console.log('📊 Accessible departments:', userDepartments);

        for (const department of userDepartments) {
            if (!department) continue;

            // Get last seen time for this department
            const [lastSeenRows] = await db.execute(
                'SELECT last_seen_at FROM last_seen_chat WHERE user_id = ? AND department = ?',
                [userId, department]
            );

            const lastSeen = lastSeenRows[0]?.last_seen_at;

            // Count messages after last seen time from OTHER USERS only
            let query = `SELECT COUNT(*) as unread_count FROM chat_messages 
                        WHERE company_id = ? AND department = ? AND user_id != ?`;
            let params = [companyId, department, userId];

            if (lastSeen) {
                query += ' AND created_at > ?';
                params.push(lastSeen);
            } else {
                // If never seen, count all messages from other users
                query += ' AND created_at IS NOT NULL';
            }

            console.log('🔍 Checking department:', department, 'lastSeen:', lastSeen);
            const [unreadRows] = await db.execute(query, params);
            const unreadCount = parseInt(unreadRows[0].unread_count);

            console.log('📨 Unread count for', department, ':', unreadCount, '(messages from others)');
            totalUnread += unreadCount;
        }

        // 2. COUNT UNREAD PRIVATE MESSAGES
        const [privateUnreadRows] = await db.execute(
            `SELECT COUNT(*) as unread_count FROM private_messages 
             WHERE receiver_id = ? AND sender_id != ? 
             AND created_at > COALESCE(
                 (SELECT last_seen_at FROM last_seen_chat 
                  WHERE user_id = ? AND department = 'private_messages'), 
                 '2000-01-01'
             )`,
            [userId, userId, userId]
        );

        const privateUnreadCount = parseInt(privateUnreadRows[0].unread_count);
        console.log('💬 Unread private messages:', privateUnreadCount);

        totalUnread += privateUnreadCount;

        console.log('🎯 Total unread count:', totalUnread, '(department:', totalUnread - privateUnreadCount, '+ private:', privateUnreadCount, ')');
        res.json({
            total: totalUnread,
            success: true
        });

    } catch (err) {
        console.error('❌ getUnreadCount error:', err);
        res.status(500).json({ error: 'Failed to get unread count' });
    }
}
// Mark messages as read
async function markAsRead(req, res) {
    try {
        const { department } = req.body;
        const { id: userId } = req.user;

        if (!department) {
            return res.status(400).json({ error: 'Department is required' });
        }

        console.log('📝 Marking messages as read for user:', userId, 'in department:', department);

        // For private messages, use a special department name
        const departmentToUpdate = department === 'private_messages' ? 'private_messages' : department;

        // Update or insert last_seen timestamp
        await db.execute(
            `INSERT INTO last_seen_chat (user_id, department, last_seen_at) 
             VALUES (?, ?, NOW()) 
             ON DUPLICATE KEY UPDATE last_seen_at = NOW()`,
            [userId, departmentToUpdate]
        );

        console.log('✅ Messages marked as read for:', departmentToUpdate);
        res.json({ success: true, message: 'Messages marked as read' });

    } catch (err) {
        console.error('❌ markAsRead error:', err);
        res.status(500).json({ error: 'Failed to mark as read' });
    }
}


async function getUsers(req, res) {
    try {
        const { companyId, id: currentUserId } = req.user;

        console.log('🔍 Fetching users for company:', companyId, 'excluding user:', currentUserId);

        const [users] = await db.execute(
            `SELECT 
                user_id as id, 
                name, 
                user_email as email, 
                user_role as role, 
                department 
             FROM users 
             WHERE company_id = ? AND user_id != ? AND is_active = 1`,
            [companyId, currentUserId]
        );

        console.log('✅ Users fetched successfully:', users.length, 'users found');
        res.json(users);

    } catch (err) {
        console.error('❌ getUsers error:', err);
        res.status(500).json({ error: 'Failed to fetch users: ' + err.message });
    }
}

async function getPrivateMessages(req, res) {
    try {
        const { userId } = req.query;
        const currentUserId = req.user.id;

        const [messages] = await db.execute(
            `SELECT 
                pm.id,
                pm.sender_id as user_id,
                u.name as user_name,
                u.user_role as user_role,
                pm.message,
                pm.file_url,
                pm.file_name,
                DATE_FORMAT(pm.created_at, '%Y-%m-%d %H:%i:%s') as created_at
             FROM private_messages pm
             JOIN users u ON pm.sender_id = u.user_id
             WHERE (pm.sender_id = ? AND pm.receiver_id = ?)
                OR (pm.sender_id = ? AND pm.receiver_id = ?)
             ORDER BY pm.created_at ASC`,
            [currentUserId, userId, userId, currentUserId]
        );

        res.json(messages);
    } catch (err) {
        console.error('getPrivateMessages error:', err);
        res.status(500).json({ error: 'Failed to fetch private messages' });
    }
}


async function sendPrivateMessage(req, res) {
    try {
        const { receiverId, message, fileUrl, fileName } = req.body;
        const { id: senderId, name: userName, role: userRole } = req.user;

        let finalMessage = message?.trim() || '';

        if (fileUrl && fileName) {
            finalMessage = finalMessage ?
                `${finalMessage} [FILE:${fileUrl}:${fileName}]` :
                `[FILE:${fileUrl}:${fileName}]`;
        }

        const [result] = await db.execute(
            `INSERT INTO private_messages (sender_id, receiver_id, message, file_url, file_name) 
             VALUES (?, ?, ?, ?, ?)`,
            [senderId, receiverId, finalMessage, fileUrl, fileName]
        );

        const [newMessage] = await db.execute(
            `SELECT 
                pm.id,
                pm.sender_id as user_id,
                u.name as user_name,
                u.user_role as user_role,
                pm.message,
                pm.file_url,
                pm.file_name,
                DATE_FORMAT(pm.created_at, '%Y-%m-%d %H:%i:%s') as created_at
             FROM private_messages pm
             JOIN users u ON pm.sender_id = u.user_id
             WHERE pm.id = ?`,
            [result.insertId]
        );

        res.status(201).json(newMessage[0]);
    } catch (err) {
        console.error('sendPrivateMessage error:', err);
        res.status(500).json({ error: 'Failed to send private message' });
    }
}

module.exports = { getMessages, sendMessage, getUserDepartments, getUnreadCount, markAsRead, getUsers, getPrivateMessages, sendPrivateMessage };