import db from '../../db.js';

// Get user notifications
const getUserNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;

        const [notifications] = await db.execute(
            `SELECT 
                notification_id,
                title,
                message,
                type,
                related_entity_type,
                related_entity_id,
                is_read,
                created_at
             FROM notifications 
             WHERE user_id = ? AND company_id = ?
             ORDER BY created_at DESC 
             LIMIT 50`,
            [userId, companyId]
        );

        res.json({
            success: true,
            data: notifications
        });
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch notifications'
        });
    }
};

// Mark notification as read
const markAsRead = async (req, res) => {
    try {
        const userId = req.user.id;
        const { notificationId } = req.params;

        await db.execute(
            `UPDATE notifications SET is_read = TRUE 
             WHERE notification_id = ? AND user_id = ?`,
            [notificationId, userId]
        );

        res.json({
            success: true,
            message: 'Notification marked as read'
        });
    } catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to mark notification as read'
        });
    }
};

// Mark all notifications as read
const markAllAsRead = async (req, res) => {
    try {
        const userId = req.user.id;

        await db.execute(
            `UPDATE notifications SET is_read = TRUE 
             WHERE user_id = ? AND is_read = FALSE`,
            [userId]
        );

        res.json({
            success: true,
            message: 'All notifications marked as read'
        });
    } catch (error) {
        console.error('Mark all as read error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to mark notifications as read'
        });
    }
};

// Get unread notification count
const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.id;

        const [result] = await db.execute(
            `SELECT COUNT(*) as unread_count 
             FROM notifications 
             WHERE user_id = ? AND is_read = FALSE`,
            [userId]
        );

        res.json({
            success: true,
            data: {
                unread_count: result[0].unread_count
            }
        });
    } catch (error) {
        console.error('Get unread count error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get unread count'
        });
    }
};

// 🔔 NOTIFICATION SERVICE FUNCTIONS (moved from service folder)

// Create notification for specific user
const createNotification = async (companyId, userId, title, message, type = 'task_assigned', relatedEntityType = 'task', relatedEntityId = null) => {
    try {
        await db.execute(
            `INSERT INTO notifications 
             (company_id, user_id, title, message, type, related_entity_type, related_entity_id) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [companyId, userId, title, message, type, relatedEntityType, relatedEntityId]
        );

        console.log(`🔔 Notification created for user ${userId}: ${title}`);
        return true;
    } catch (error) {
        console.error('Create notification error:', error);
        return false;
    }
};

// Notify CEO about all task assignments
const notifyCEOAboutTask = async (companyId, taskTitle, assignedToName, createdByName) => {
    try {
        // Find CEO user
        const [ceoUsers] = await db.execute(
            `SELECT user_id FROM users WHERE company_id = ? AND is_ceo = 1 LIMIT 1`,
            [companyId]
        );

        if (ceoUsers.length > 0) {
            const ceoUserId = ceoUsers[0].user_id;
            const title = 'New Task Assignment';
            const message = `Task "${taskTitle}" assigned to ${assignedToName} by ${createdByName}`;

            await createNotification(companyId, ceoUserId, title, message, 'task_assigned');
        }
    } catch (error) {
        console.error('Notify CEO error:', error);
    }
};

// Notify assigned user about their task
const notifyAssignedUser = async (companyId, assignedToUserId, taskTitle, createdByName) => {
    try {
        const title = 'New Task Assigned to You';
        const message = `You have been assigned task "${taskTitle}" by ${createdByName}`;

        await createNotification(companyId, assignedToUserId, title, message, 'task_assigned');
    } catch (error) {
        console.error('Notify assigned user error:', error);
    }
};

// Notify task creator about status changes
const notifyTaskCreator = async (companyId, createdByUserId, taskTitle, newStatus, updatedByName) => {
    try {
        const title = 'Task Status Updated';
        const message = `Task "${taskTitle}" status changed to ${newStatus} by ${updatedByName}`;

        await createNotification(companyId, createdByUserId, title, message, 'task_updated');
    } catch (error) {
        console.error('Notify task creator error:', error);
    }
};


// Notify department members about new chat messages
const notifyChatMessage = async (companyId, department, message, senderName, senderId) => {
    try {
        console.log(`🔔 Creating chat notifications for department: ${department}`);

        // Get all users in this department (except the sender)
        const [departmentUsers] = await db.execute(
            `SELECT user_id FROM users 
             WHERE company_id = ? AND department = ? AND user_id != ?`,
            [companyId, department, senderId]
        );

        console.log(`👥 Notifying ${departmentUsers.length} users in ${department}`);

        let notificationCount = 0;

        for (const user of departmentUsers) {
            const title = 'New Chat Message';
            const messageText = `${senderName} sent a message in ${department} chat: "${message.substring(0, 50)}${message.length > 50 ? '...' : ''}"`;

            const success = await createNotification(
                companyId,
                user.user_id,
                title,
                messageText,
                'chat_message',
                'chat',
                null // No specific entity ID for chat
            );

            if (success) notificationCount++;
        }

        console.log(`✅ Created ${notificationCount} chat notifications`);
        return notificationCount;

    } catch (error) {
        console.error('❌ notifyChatMessage error:', error);
        return 0;
    }
};

export {
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    getUnreadCount,
    createNotification,
    notifyCEOAboutTask,
    notifyAssignedUser,
    notifyTaskCreator,
    notifyChatMessage  // Add this
};
