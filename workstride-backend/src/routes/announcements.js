import express from 'express';
import db from '../../db.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// GET all announcements for user's company
router.get('/', auth, async (req, res) => {
    try {
        console.log('🔍 DEBUG: Announcements route called');
        console.log('🔍 DEBUG: User:', req.user);

        const userId = req.user.id;
        const companyId = req.user.companyId;
        const userRole = req.user.role?.toLowerCase();
        const userDepartment = req.user.department;

        console.log('🔍 DEBUG: User Department:', userDepartment, 'User Role:', userRole);

        // Check if user is CEO
        const isCEO = userRole === 'ceo';

        console.log('🔍 DEBUG: Is CEO:', isCEO);

        // Try to fetch announcements with department filtering
        console.log('🔍 DEBUG: Attempting to fetch announcements...');
        try {
            let query = `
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
            `;

            let queryParams = [userId, companyId];

            // Add department filtering for non-CEO users
            if (!isCEO) {
                query += ` AND (a.department = 'all' OR a.department = ?)`;
                queryParams.push(userDepartment);
            }

            query += ` ORDER BY a.created_at DESC`;

            console.log('🔍 DEBUG: SQL Query:', query);
            console.log('🔍 DEBUG: Query Params:', queryParams);

            const [announcements] = await db.execute(query, queryParams);

            console.log('✅ DEBUG: Successfully fetched', announcements.length, 'announcements');
            console.log('🔍 DEBUG: Announcements with departments:', announcements.map(a => ({
                id: a.announcement_id,
                title: a.title,
                department: a.department
            })));

            res.json({
                success: true,
                data: announcements
            });

        } catch (queryError) {
            console.error('❌ DEBUG: SQL Query failed:', queryError);
            console.error('❌ DEBUG: SQL Error code:', queryError.code);
            console.error('❌ DEBUG: SQL Error message:', queryError.message);

            // Return empty array if query fails
            res.json({
                success: true,
                data: [],
                message: 'Query failed, returning empty array'
            });
        }

    } catch (error) {
        console.error('💥 DEBUG: Unhandled error in announcements route:', error);
        console.error('💥 DEBUG: Error stack:', error.stack);

        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});


// CREATE new announcement (CEO only)
router.post('/', auth, async (req, res) => {
    try {
        const { title, message, priority = 'normal', department = 'all' } = req.body; // ADD department here
        const userId = req.user.id;
        const companyId = req.user.companyId;

        console.log('📝 Creating announcement:', { title, department, userId, companyId });

        // Check if user is CEO
        const isUserCEO =
            req.user.role === 'CEO' ||
            req.user.role === 'ceo' ||
            req.user.is_ceo === true;

        if (!isUserCEO) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only CEO can create announcements.'
            });
        }

        if (!title || !message) {
            return res.status(400).json({
                success: false,
                message: 'Title and message are required'
            });
        }

        // UPDATE THIS QUERY TO INCLUDE DEPARTMENT
        const [result] = await db.execute(`
            INSERT INTO announcements (title, message, priority, author_id, company_id, department)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [title, message, priority, userId, companyId, department]); // ADD department here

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
        console.error('❌ Error creating announcement:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating announcement',
            error: error.message
        });
    }
});

// DELETE announcement (only author or senior roles)
router.delete('/:id', auth, async (req, res) => {
    try {
        const announcementId = req.params.id;
        const userId = req.user.id;  // Changed from user_id to id

        console.log('🗑️ Deleting announcement:', announcementId, 'by user:', userId);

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

        // Check if user is author or has senior role
        const seniorRoles = ['admin', 'manager', 'director', 'ceo', 'supervisor'];
        const isAuthor = announcement.author_id === userId;
        const isSenior = seniorRoles.includes(req.user.role) || req.user.is_ceo;  // Changed from user_role to role

        if (!isAuthor && !isSenior) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only delete your own announcements.'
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
        console.error('❌ Error deleting announcement:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting announcement',
            error: error.message
        });
    }
});

// MARK announcement as read
router.post('/:id/read', auth, async (req, res) => {
    try {
        const announcementId = req.params.id;
        const userId = req.user.id;  // Changed from user_id to id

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
        console.error('❌ Error marking announcement as read:', error);
        res.status(500).json({
            success: false,
            message: 'Error marking announcement as read',
            error: error.message
        });
    }
});

export default router;