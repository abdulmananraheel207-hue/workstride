// src/middleware/checkPermissions.js
import db from '../../db.js';

// Simple permission check function
export const canManageTasks = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;

        // Check if user is CEO
        const [userRows] = await db.execute(
            'SELECT is_ceo FROM users WHERE user_id = ? AND company_id = ?',
            [userId, companyId]
        );

        if (userRows.length === 0) {
            return res.status(403).json({ error: 'User not found' });
        }

        const user = userRows[0];
        if (user.is_ceo) {
            return next();
        }

        // Check permissions for non-CEO users
        const [permissionRows] = await db.execute(
            'SELECT can_manage_tasks FROM user_permissions WHERE user_id = ? AND company_id = ?',
            [userId, companyId]
        );

        if (permissionRows.length === 0 || !permissionRows[0].can_manage_tasks) {
            return res.status(403).json({
                error: 'Access denied - task management permission required'
            });
        }

        next();
    } catch (error) {
        console.error('Permission check error:', error);
        res.status(500).json({ error: 'Permission check failed' });
    }
};

export const canManageHierarchy = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;

        // Check if user is CEO
        const [userRows] = await db.execute(
            'SELECT is_ceo FROM users WHERE user_id = ? AND company_id = ?',
            [userId, companyId]
        );

        if (userRows.length === 0) {
            return res.status(403).json({ error: 'User not found' });
        }

        const user = userRows[0];
        if (user.is_ceo) {
            return next();
        }

        // Check permissions for non-CEO users
        const [permissionRows] = await db.execute(
            'SELECT can_manage_hierarchy FROM user_permissions WHERE user_id = ? AND company_id = ?',
            [userId, companyId]
        );

        if (permissionRows.length === 0 || !permissionRows[0].can_manage_hierarchy) {
            return res.status(403).json({
                error: 'Access denied - hierarchy management permission required'
            });
        }

        next();
    } catch (error) {
        console.error('Permission check error:', error);
        res.status(500).json({ error: 'Permission check failed' });
    }
};