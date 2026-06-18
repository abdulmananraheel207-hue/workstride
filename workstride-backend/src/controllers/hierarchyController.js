// src/controllers/hierarchyController.js
const db = require('../../db');
const bcrypt = require('bcryptjs');
const sendEmail = require('../utils/sendEmail');

async function createHierarchy(req, res) {
    try {
        // only CEO allowed
        if (!req.user || (req.user.role && req.user.role.toLowerCase() !== 'ceo')) {
            return res.status(403).json({ error: 'Access denied' });
        }
        const companyId = req.user.companyId;
        const { hierarchy } = req.body; // array of { department, role, email, password, parentId, level }

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();
            for (const node of hierarchy) {
                const hashed = await bcrypt.hash(node.password || Math.random().toString(36).slice(-8), 10);
                // determine reports_to: if parentId provided and is numeric -> that user_id; if 'ceo' -> null (CEO is top)
                let reportsTo = null;
                if (node.parentId && node.parentId !== 'ceo') {
                    reportsTo = node.parentId;
                } else if (node.parentId === 'ceo') {
                    // reports to CEO (which is req.user.id)
                    reportsTo = req.user.id;
                }

                const [r] = await conn.execute(
                    'INSERT INTO users (company_id, name, user_email, user_password, user_role, department, reports_to, hierarchy_level, parent_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [companyId, node.email.split('@')[0], node.email, hashed, node.role, node.department || null, reportsTo, node.level || 0, node.parentId === 'ceo' ? null : node.parentId]
                );

                // send welcome email
                await sendEmail(node.email, 'Your Workstride account', `Email: ${node.email}`, `<p>Your account is created. Email: ${node.email}<br/>Password: (the one you provided)</p>`);
            }

            // Update CEO's has_created_hierarchy flag
            await conn.execute('UPDATE users SET has_created_hierarchy = TRUE, is_ceo = TRUE WHERE id = ?', [req.user.id]);

            await conn.commit();
            res.status(201).json({ message: 'Hierarchy created' });
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    } catch (err) {
        console.error('createHierarchy', err);
        res.status(500).json({ error: 'Failed' });
    }
}

async function checkHierarchyStatus(req, res) {
    try {
        if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

        const [rows] = await db.execute(
            'SELECT is_ceo, has_created_hierarchy FROM users WHERE id = ?',
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.status(200).json({
            is_ceo: !!rows[0].is_ceo,
            has_created_hierarchy: !!rows[0].has_created_hierarchy
        });
    } catch (err) {
        console.error('checkHierarchyStatus', err);
        res.status(500).json({ error: 'Failed to check hierarchy status' });
    }
}

async function addMember(req, res) {
    try {
        // Import permission utilities
        const { hasPermission } = require('../utils/permissionUtils');
        
        const companyId = req.user.companyId;
        const userId = req.user.id;
        const userRole = req.user.role;
        const { department, role, email, password, reportsTo, name } = req.body;
        
        // Check if user has permission to manage users
        const canManageUsers = await hasPermission(companyId, userId, userRole, 'manage_users');
        const isCEO = (userRole || '').toLowerCase() === 'ceo' || req.user.is_ceo;
        
        if (!canManageUsers && !isCEO) {
            return res.status(403).json({ error: 'You do not have permission to add members' });
        }
        
        // If not CEO, ensure the new member reports to the current user or their subordinates
        if (!isCEO && reportsTo !== userId) {
            const { isSubordinate } = require('../utils/permissionUtils');
            const isReportingToSubordinate = await isSubordinate(companyId, userId, reportsTo);
            
            if (!isReportingToSubordinate) {
                return res.status(403).json({ error: 'You can only add members who report to you or your subordinates' });
            }
        }

        const [exists] = await db.execute('SELECT user_id FROM users WHERE user_email = ? AND company_id = ?', [email, companyId]);
        if (exists.length > 0) return res.status(400).json({ error: 'Email exists' });

        const hashed = await bcrypt.hash(password, 10);
        const [r] = await db.execute('INSERT INTO users (company_id, name, user_email, user_password, user_role, department, reports_to) VALUES (?, ?, ?, ?, ?, ?, ?)', [companyId, name || email.split('@')[0], email, hashed, role || 'employee', department || null, reportsTo || null]);

        await sendEmail(email, 'Welcome to Workstride', `Your account is created. Email: ${email}`, `<p>Your account is created. Email: ${email}</p>`);
        res.status(201).json({ message: 'Member added', userId: r.insertId });
    } catch (err) {
        console.error('addMember', err);
        res.status(500).json({ error: 'Failed to add member' });
    }
}

async function getHierarchy(req, res) {
    try {
        const companyId = req.user.companyId;
        const [rows] = await db.execute('SELECT user_id, name, user_email, user_role, department, reports_to, created_at FROM users WHERE company_id = ? ORDER BY user_role, created_at', [companyId]);
        res.json(rows);
    } catch (err) {
        console.error('getHierarchy', err);
        res.status(500).json({ error: 'Failed to get hierarchy' });
    }
}

async function getTree(req, res) {
    try {
        const companyId = req.user.companyId;
        const [rows] = await db.execute('SELECT user_id, name, user_email, user_role, department, reports_to FROM users WHERE company_id = ?', [companyId]);
        // build tree
        const map = {};
        rows.forEach(r => map[r.user_id] = { ...r, children: [] });
        const tree = [];
        rows.forEach(r => {
            if (r.reports_to && map[r.reports_to]) {
                map[r.reports_to].children.push(map[r.user_id]);
            } else {
                tree.push(map[r.user_id]);
            }
        });
        res.json(tree);
    } catch (err) {
        console.error('getTree', err);
        res.status(500).json({ error: 'Failed' });
    }
}

async function updateMember(req, res) {
    try {
        // Import permission utilities
        const { hasPermission, isSubordinate } = require('../utils/permissionUtils');
        
        const companyId = req.user.companyId;
        const userId = req.user.id;
        const userRole = req.user.role;
        const targetId = req.params.userId;
        const { name, role, department, reports_to, password } = req.body;
        
        // Check if user has permission to manage users
        const canManageUsers = await hasPermission(companyId, userId, userRole, 'manage_users');
        const isCEO = (userRole || '').toLowerCase() === 'ceo' || req.user.is_ceo;
        
        if (!canManageUsers && !isCEO) {
            return res.status(403).json({ error: 'You do not have permission to update members' });
        }
        
        // If not CEO, ensure the member being updated is a subordinate
        if (!isCEO) {
            const isUserSubordinate = await isSubordinate(companyId, userId, targetId);
            
            if (!isUserSubordinate) {
                return res.status(403).json({ error: 'You can only update your subordinates' });
            }
            
            // If reports_to is being changed, ensure it's to the current user or their subordinates
            if (reports_to && reports_to !== userId) {
                const isReportingToSubordinate = await isSubordinate(companyId, userId, reports_to);
                
                if (!isReportingToSubordinate) {
                    return res.status(403).json({ error: 'You can only reassign members to yourself or your subordinates' });
                }
            }
        }

        let updateQuery = 'UPDATE users SET name = COALESCE(?, name), user_role = COALESCE(?, user_role), department = COALESCE(?, department), reports_to = ?';
        let queryParams = [name, role, department, reports_to || null];

        // Add password to update if provided
        if (password && password.trim() !== '') {
            const hashedPassword = await bcrypt.hash(password, 10);
            updateQuery += ', user_password = ?';
            queryParams.push(hashedPassword);
            console.log('🔐 Password included in update');
        }

        updateQuery += ' WHERE user_id = ? AND company_id = ?';
        queryParams.push(targetId, companyId);

        console.log('📤 Executing:', updateQuery);
        console.log('📦 Params:', queryParams);

        const [r] = await db.execute(updateQuery, queryParams);

        if (r.affectedRows === 0) return res.status(404).json({ error: 'User not found' });
        res.json({ message: 'Member updated successfully' });
    } catch (err) {
        console.error('updateMember error:', err);
        res.status(500).json({ error: 'Failed to update member' });
    }
}

async function deleteMember(req, res) {
    try {
        if (req.user.role.toLowerCase() !== 'ceo') return res.status(403).json({ error: 'Access denied' });
        const companyId = req.user.companyId;
        const targetId = req.params.userId;

        // Prevent deleting CEO
        const [u] = await db.execute('SELECT user_role FROM users WHERE user_id = ? AND company_id = ?', [targetId, companyId]);
        if (u.length === 0) return res.status(404).json({ error: 'Not found' });
        if (u[0].user_role && u[0].user_role.toLowerCase() === 'ceo') return res.status(400).json({ error: 'Cannot delete CEO' });

        // 🔄 HANDLE FOREIGN KEY CONSTRAINTS FROM TASKS TABLE

        // 1. Update tasks where user is the original assignee
        await db.execute(
            'UPDATE tasks SET assigned_to = NULL WHERE assigned_to = ? AND company_id = ?',
            [targetId, companyId]
        );

        // 2. Update tasks where user is the reassigned_to
        await db.execute(
            'UPDATE tasks SET reassigned_to = NULL WHERE reassigned_to = ? AND company_id = ?',
            [targetId, companyId]
        );

        // 3. Update tasks where user is the reassigned_by
        await db.execute(
            'UPDATE tasks SET reassigned_by = NULL WHERE reassigned_by = ? AND company_id = ?',
            [targetId, companyId]
        );

        // 4. DELETE notifications instead of setting user_id to NULL (since user_id cannot be null)
        await db.execute(
            'DELETE FROM notifications WHERE user_id = ? AND company_id = ?',
            [targetId, companyId]
        );

        // 5. set reports_to null for children
        await db.execute('UPDATE users SET reports_to = NULL WHERE reports_to = ? AND company_id = ?', [targetId, companyId]);

        // Now delete the user
        const [r] = await db.execute('DELETE FROM users WHERE user_id = ? AND company_id = ?', [targetId, companyId]);

        if (r.affectedRows === 0) return res.status(404).json({ error: 'Not found' });

        res.json({
            success: true,
            message: 'Member deleted successfully'
        });
    } catch (err) {
        console.error('deleteMember error:', err);

        // More specific error handling
        if (err.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({
                error: 'Cannot delete member. There are still references to this user in the system.'
            });
        }

        res.status(500).json({
            error: 'Failed to delete member',
            details: err.message
        });
    }
}
async function getRoles(req, res) {
    try {
        const companyId = req.user.companyId;
        const [rows] = await db.execute('SELECT role_id, role_name FROM roles ORDER BY role_name');
        res.json(rows);
    } catch (err) {
        console.error('getRoles', err);
        res.status(500).json({ error: 'Failed' });
    }
}

module.exports = {
    createHierarchy,
    addMember,
    getHierarchy,
    getTree,
    updateMember,
    deleteMember,
    getRoles,
    checkHierarchyStatus
};
