const db = require('../../db');


const announcementController = {
    // GET all announcements for user's company
    getAllAnnouncements: async (req, res) => {
        try {
            const userId = req.user.user_id;
            const companyId = req.user.company_id;

            const [announcements] = await db.execute(`
                SELECT 
                    a.*,
                    u.name as author_name,
                    u.user_email as author_email,
                    EXISTS (
                        SELECT 1 FROM announcement_reads ar 
                        WHERE ar.announcement_id = a.announcement_id 
                        AND ar.user_id = ?
                    ) as is_read
                FROM announcements a
                LEFT JOIN users u ON a.author_id = u.user_id
                WHERE a.company_id = ? AND a.is_active = TRUE
                ORDER BY 
                    CASE a.priority
                        WHEN 'high' THEN 1
                        WHEN 'medium' THEN 2
                        WHEN 'normal' THEN 3
                        WHEN 'low' THEN 4
                    END,
                    a.created_at DESC
            `, [userId, companyId]);

            res.json({
                success: true,
                data: announcements
            });
        } catch (error) {
            console.error('Error fetching announcements:', error);
            res.status(500).json({
                success: false,
                message: 'Error fetching announcements'
            });
        }
    },

    // CREATE new announcement (based on hierarchy)
    createAnnouncement: async (req, res) => {
        try {
            const { title, message, priority = 'normal' } = req.body;
            const userId = req.user.user_id;
            const companyId = req.user.company_id;
            const userRole = req.user.user_role;
            
            // Import permission utilities
            const { hasPermission } = require('../utils/permissionUtils');
            
            // Check if user has permission to create announcements
            const canCreateAnnouncement = await hasPermission(companyId, userId, userRole, 'create_announcement');
            const isCEO = (userRole || '').toLowerCase() === 'ceo' || req.user.is_ceo;
            
            if (!canCreateAnnouncement && !isCEO) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied. Only users with subordinates can create announcements.'
                });
            }

            if (!title || !message) {
                return res.status(400).json({
                    success: false,
                    message: 'Title and message are required'
                });
            }

            const [result] = await db.execute(`
                INSERT INTO announcements (title, message, priority, author_id, company_id)
                VALUES (?, ?, ?, ?, ?)
            `, [title, message, priority, userId, companyId]);

            // Get the created announcement with author info
            const [newAnnouncement] = await db.execute(`
                SELECT a.*, u.name as author_name 
                FROM announcements a 
                LEFT JOIN users u ON a.author_id = u.user_id 
                WHERE a.announcement_id = ?
            `, [result.insertId]);

            res.json({
                success: true,
                message: 'Announcement created successfully',
                data: newAnnouncement[0]
            });
        } catch (error) {
            console.error('Error creating announcement:', error);
            res.status(500).json({
                success: false,
                message: 'Error creating announcement'
            });
        }
    },

    // DELETE announcement (based on hierarchy)
    deleteAnnouncement: async (req, res) => {
        try {
            const announcementId = req.params.id;
            const userId = req.user.user_id;
            const companyId = req.user.company_id;
            const userRole = req.user.user_role;

            // Check if announcement exists and user has permission
            const [announcements] = await db.execute(
                'SELECT * FROM announcements WHERE announcement_id = ?',
                [announcementId]
            );

            if (announcements.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Announcement not found'
                });
            }

            const announcement = announcements[0];

            // Import permission utilities
            const { hasPermission } = require('../utils/permissionUtils');
            
            // Check if user has permission to delete this announcement
            const canDeleteAnnouncement = await hasPermission(
                companyId, 
                userId, 
                userRole, 
                'delete_announcement', 
                { createdBy: announcement.author_id }
            );
            const isCEO = (userRole || '').toLowerCase() === 'ceo' || req.user.is_ceo;
            
            if (!canDeleteAnnouncement && !isCEO && announcement.author_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied. Only the creator, their superiors, or CEO can delete announcements.'
                });
            }

            // Soft delete by setting is_active to false
            await db.execute(
                'UPDATE announcements SET is_active = FALSE WHERE announcement_id = ?',
                [announcementId]
            );

            res.json({
                success: true,
                message: 'Announcement deleted successfully'
            });
        } catch (error) {
            console.error('Error deleting announcement:', error);
            res.status(500).json({
                success: false,
                message: 'Error deleting announcement'
            });
        }
    },

    // MARK announcement as read
    markAsRead: async (req, res) => {
        try {
            const announcementId = req.params.id;
            const userId = req.user.user_id;

            // Check if announcement exists
            const [announcements] = await db.execute(
                'SELECT * FROM announcements WHERE announcement_id = ? AND is_active = TRUE',
                [announcementId]
            );

            if (announcements.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Announcement not found'
                });
            }

            // Mark as read (ignore duplicate errors)
            try {
                await db.execute(`
                    INSERT INTO announcement_reads (announcement_id, user_id)
                    VALUES (?, ?)
                `, [announcementId, userId]);
            } catch (error) {
                // Ignore duplicate entry errors
                if (error.code !== 'ER_DUP_ENTRY') {
                    throw error;
                }
            }

            res.json({
                success: true,
                message: 'Announcement marked as read'
            });
        } catch (error) {
            console.error('Error marking announcement as read:', error);
            res.status(500).json({
                success: false,
                message: 'Error marking announcement as read'
            });
        }
    }
};

module.exports = announcementController;