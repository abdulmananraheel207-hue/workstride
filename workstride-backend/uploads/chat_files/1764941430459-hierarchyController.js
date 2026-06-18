// src/controllers/hierarchyController.js
const db = require('../../db');
const bcrypt = require('bcryptjs');
const sendEmail = require('../utils/sendEmail');

// Helper function to set user permissions
async function setUserPermissions(conn, userId, companyId, permissions = {}) {
    const {
        can_manage_hierarchy = false,
        can_manage_tasks = false,
        can_manage_departments = false,
        can_manage_projects = false,
        can_manage_announcements = false,
        can_manage_multiple_departments = false
    } = permissions;

    await conn.execute(
        `INSERT INTO user_permissions 
         (user_id, company_id, can_manage_hierarchy, can_manage_tasks, can_manage_departments, can_manage_projects, can_manage_announcements, can_manage_multiple_departments) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         can_manage_hierarchy = VALUES(can_manage_hierarchy),
         can_manage_tasks = VALUES(can_manage_tasks),
         can_manage_departments = VALUES(can_manage_departments),
         can_manage_projects = VALUES(can_manage_projects),
         can_manage_announcements = VALUES(can_manage_announcements),
         can_manage_multiple_departments = VALUES(can_manage_multiple_departments)`,
        [userId, companyId, can_manage_hierarchy, can_manage_tasks, can_manage_departments, can_manage_projects, can_manage_announcements, can_manage_multiple_departments]
    );
}

// Get user permissions
async function getUserPermissions(userId, companyId) {
    const [rows] = await db.execute(
        'SELECT * FROM user_permissions WHERE user_id = ? AND company_id = ?',
        [userId, companyId]
    );

    if (rows.length === 0) {
        return {
            can_manage_hierarchy: false,
            can_manage_tasks: false,
            can_manage_departments: false,
            can_manage_projects: false,
            can_manage_announcements: false,
            can_manage_multiple_departments: false
        };
    }

    return rows[0];
}

// Get user's departments
async function getUserDepartments(userId, companyId) {
    const [rows] = await db.execute(
        `SELECT d.department_id, d.name, ud.is_primary
         FROM user_departments ud
         JOIN departments d ON ud.department_id = d.department_id
         WHERE ud.user_id = ? AND ud.company_id = ?
         ORDER BY ud.is_primary DESC`,
        [userId, companyId]
    );
    return rows;
}

// Check if user has hierarchy management access
async function checkHierarchyAccess(user, companyId) {
    // CEO always has access
    if (user.role && user.role.toLowerCase() === 'ceo') {
        return true;
    }

    // Check permissions for non-CEO users
    const permissions = await getUserPermissions(user.id, companyId);
    return permissions.can_manage_hierarchy;
}

async function createHierarchy(req, res) {
    try {
        // Only CEO allowed
        if (!req.user || (req.user.role && req.user.role.toLowerCase() !== 'ceo')) {
            return res.status(403).json({ error: 'Access denied' });
        }
        const companyId = req.user.companyId;
        const { hierarchy } = req.body;

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();
            for (const node of hierarchy) {
                const hashed = await bcrypt.hash(node.password || Math.random().toString(36).slice(-8), 10);
                let reportsTo = null;
                if (node.parentId && node.parentId !== 'ceo') {
                    reportsTo = node.parentId;
                } else if (node.parentId === 'ceo') {
                    reportsTo = req.user.id;
                }

                const [r] = await conn.execute(
                    'INSERT INTO users (company_id, name, user_email, user_password, user_role, department, reports_to, hierarchy_level, parent_id, allow_multiple_departments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [companyId, node.email.split('@')[0], node.email, hashed, node.role, node.department || null, reportsTo, node.level || 0, node.parentId === 'ceo' ? null : node.parentId, node.allow_multiple_departments || false]
                );

                // Set default permissions for new users
                await setUserPermissions(conn, r.insertId, companyId, {});

                // Add to user_departments if department is provided
                if (node.department) {
                    const [deptRows] = await db.execute(
                        'SELECT department_id FROM departments WHERE name = ? AND company_id = ?',
                        [node.department, companyId]
                    );
                    if (deptRows.length > 0) {
                        await conn.execute(
                            'INSERT INTO user_departments (user_id, department_id, company_id, is_primary) VALUES (?, ?, ?, ?)',
                            [r.insertId, deptRows[0].department_id, companyId, 1]
                        );
                    }
                }

                await sendEmail(node.email, 'Your Workstride account', `Email: ${node.email}`, `<p>Your account is created. Email: ${node.email}<br/>Password: (the one you provided)</p>`);
            }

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
    let connection;
    try {
        const hasAccess = await checkHierarchyAccess(req.user, req.user.companyId);
        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const companyId = req.user.companyId;
        const {
            department,
            departments = [],
            role_id,
            email,
            password,
            reportsTo,
            name,
            permissions = {}
        } = req.body;

        console.log('📝 Creating member with role_id:', role_id, 'departments:', departments, 'and permissions:', permissions);

        // Check if email exists
        const [exists] = await db.execute(
            'SELECT user_id FROM users WHERE user_email = ? AND company_id = ?',
            [email, companyId]
        );
        if (exists.length > 0) {
            return res.status(400).json({ error: 'Email exists in company' });
        }

        // Get role name from roles table using role_id
        let roleName = 'employee';
        if (role_id) {
            const [roleRows] = await db.execute(
                'SELECT role_name FROM roles WHERE role_id = ? AND company_id = ?',
                [role_id, companyId]
            );
            if (roleRows.length > 0) {
                roleName = roleRows[0].role_name;
            } else {
                return res.status(400).json({ error: 'Invalid role selected' });
            }
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // For backward compatibility, store primary department in users table
            let primaryDepartment = null;
            if (departments && departments.length > 0) {
                // Get first department as primary
                const [deptRows] = await db.execute(
                    'SELECT name FROM departments WHERE department_id = ? AND company_id = ?',
                    [departments[0], companyId]
                );
                if (deptRows.length > 0) {
                    primaryDepartment = deptRows[0].name;
                }
            } else if (department) {
                primaryDepartment = department;
            }

            // Create user with primary department
            const hashed = await bcrypt.hash(password, 10);
            const [r] = await connection.execute(
                'INSERT INTO users (company_id, name, user_email, user_password, user_role, department, reports_to, allow_multiple_departments) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [companyId, name || email.split('@')[0], email, hashed, roleName, primaryDepartment, reportsTo || null, permissions.can_manage_multiple_departments ? 1 : 0]
            );

            const newUserId = r.insertId;

            // Add multiple departments if specified
            if (departments && departments.length > 0) {
                for (let i = 0; i < departments.length; i++) {
                    const deptId = departments[i];
                    await connection.execute(
                        'INSERT INTO user_departments (user_id, department_id, company_id, is_primary) VALUES (?, ?, ?, ?)',
                        [newUserId, deptId, companyId, i === 0 ? 1 : 0]
                    );
                }
            } else if (department) {
                // Single department - find department ID
                const [deptRows] = await db.execute(
                    'SELECT department_id FROM departments WHERE name = ? AND company_id = ?',
                    [department, companyId]
                );
                if (deptRows.length > 0) {
                    await connection.execute(
                        'INSERT INTO user_departments (user_id, department_id, company_id, is_primary) VALUES (?, ?, ?, ?)',
                        [newUserId, deptRows[0].department_id, companyId, 1]
                    );
                }
            }

            // Create permissions record
            await connection.execute(
                `INSERT INTO user_permissions 
                 (user_id, company_id, can_manage_tasks, can_manage_hierarchy, can_manage_departments, can_manage_projects, can_manage_announcements, can_manage_multiple_departments) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    newUserId,
                    companyId,
                    permissions.can_manage_tasks ? 1 : 0,
                    permissions.can_manage_hierarchy ? 1 : 0,
                    permissions.can_manage_departments ? 1 : 0,
                    permissions.can_manage_projects ? 1 : 0,
                    permissions.can_manage_announcements ? 1 : 0,
                    permissions.can_manage_multiple_departments ? 1 : 0
                ]
            );

            await connection.commit();

            // Send email
            await sendEmail(email, 'Welcome to Workstride', `Your account created. Email: ${email}`, `<p>Your account created. Email: ${email}</p>`);

            res.status(201).json({
                success: true,
                message: 'Member added',
                userId: newUserId
            });

        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error('addMember', err);
        res.status(500).json({ error: 'Failed to add member' });
    }
}

async function getHierarchy(req, res) {
    try {
        const companyId = req.user.companyId;
        const [rows] = await db.execute(
            `SELECT u.user_id, u.name, u.user_email, u.user_role, u.department, u.reports_to, u.created_at, 
                    u.allow_multiple_departments,
                    GROUP_CONCAT(DISTINCT d.name ORDER BY ud.is_primary DESC SEPARATOR ', ') as all_departments
             FROM users u
             LEFT JOIN user_departments ud ON u.user_id = ud.user_id AND u.company_id = ud.company_id
             LEFT JOIN departments d ON ud.department_id = d.department_id
             WHERE u.company_id = ?
             GROUP BY u.user_id
             ORDER BY u.user_role, u.created_at`,
            [companyId]
        );
        res.json(rows);
    } catch (err) {
        console.error('getHierarchy', err);
        res.status(500).json({ error: 'Failed to get hierarchy' });
    }
}

async function getTree(req, res) {
    try {
        const companyId = req.user.companyId;
        const [rows] = await db.execute(
            `SELECT u.user_id, u.name, u.user_email, u.user_role, u.department, u.reports_to, u.allow_multiple_departments,
                    GROUP_CONCAT(DISTINCT d.name ORDER BY ud.is_primary DESC SEPARATOR ', ') as all_departments
             FROM users u
             LEFT JOIN user_departments ud ON u.user_id = ud.user_id AND u.company_id = ud.company_id
             LEFT JOIN departments d ON ud.department_id = d.department_id
             WHERE u.company_id = ?
             GROUP BY u.user_id`,
            [companyId]
        );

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
    let connection;
    try {
        const hasAccess = await checkHierarchyAccess(req.user, req.user.companyId);
        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const companyId = req.user.companyId;
        const targetId = req.params.userId;
        const {
            name,
            role_id,
            department,
            departments = [],
            reports_to,
            password,
            permissions
        } = req.body;

        console.log('📝 Updating member with departments:', departments, 'and permissions:', permissions);

        // Get role name from roles table using role_id
        let roleName = null;
        if (role_id) {
            const [roleRows] = await db.execute(
                'SELECT role_name FROM roles WHERE role_id = ? AND company_id = ?',
                [role_id, companyId]
            );
            if (roleRows.length > 0) {
                roleName = roleRows[0].role_name;
            } else {
                return res.status(400).json({ error: 'Invalid role selected' });
            }
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Update user with primary department
            let primaryDepartment = null;
            if (departments && departments.length > 0) {
                // Get first department as primary
                const [deptRows] = await db.execute(
                    'SELECT name FROM departments WHERE department_id = ? AND company_id = ?',
                    [departments[0], companyId]
                );
                if (deptRows.length > 0) {
                    primaryDepartment = deptRows[0].name;
                }
            } else if (department) {
                primaryDepartment = department;
            }

            let updateQuery = 'UPDATE users SET name = COALESCE(?, name), user_role = COALESCE(?, user_role), department = COALESCE(?, department), reports_to = ?, allow_multiple_departments = COALESCE(?, allow_multiple_departments)';
            let queryParams = [name, roleName, primaryDepartment, reports_to || null, permissions?.can_manage_multiple_departments ? 1 : 0];

            if (password && password.trim() !== '') {
                const hashedPassword = await bcrypt.hash(password, 10);
                updateQuery += ', user_password = ?';
                queryParams.push(hashedPassword);
            }

            updateQuery += ' WHERE user_id = ? AND company_id = ?';
            queryParams.push(targetId, companyId);

            const [r] = await connection.execute(updateQuery, queryParams);

            if (r.affectedRows === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'User not found' });
            }

            // Update user departments if provided
            if (departments && Array.isArray(departments)) {
                // Remove existing department assignments
                await connection.execute(
                    'DELETE FROM user_departments WHERE user_id = ? AND company_id = ?',
                    [targetId, companyId]
                );

                // Add new department assignments
                for (let i = 0; i < departments.length; i++) {
                    const deptId = departments[i];
                    await connection.execute(
                        'INSERT INTO user_departments (user_id, department_id, company_id, is_primary) VALUES (?, ?, ?, ?)',
                        [targetId, deptId, companyId, i === 0 ? 1 : 0]
                    );
                }
            }

            // Update permissions
            if (permissions) {
                await connection.execute(
                    `INSERT INTO user_permissions 
                     (user_id, company_id, can_manage_tasks, can_manage_hierarchy, can_manage_departments, can_manage_projects, can_manage_announcements, can_manage_multiple_departments) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE
                     can_manage_tasks = VALUES(can_manage_tasks),
                     can_manage_hierarchy = VALUES(can_manage_hierarchy),
                     can_manage_departments = VALUES(can_manage_departments),
                     can_manage_projects = VALUES(can_manage_projects),
                     can_manage_announcements = VALUES(can_manage_announcements),
                     can_manage_multiple_departments = VALUES(can_manage_multiple_departments),
                     updated_at = CURRENT_TIMESTAMP`,
                    [
                        targetId,
                        companyId,
                        permissions.can_manage_tasks ? 1 : 0,
                        permissions.can_manage_hierarchy ? 1 : 0,
                        permissions.can_manage_departments ? 1 : 0,
                        permissions.can_manage_projects ? 1 : 0,
                        permissions.can_manage_announcements ? 1 : 0,
                        permissions.can_manage_multiple_departments ? 1 : 0
                    ]
                );
            }

            await connection.commit();
            res.json({
                success: true,
                message: 'Member updated successfully'
            });

        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error('updateMember error:', err);
        res.status(500).json({ error: 'Failed to update member' });
    }
}

async function deleteMember(req, res) {
    try {
        const hasAccess = await checkHierarchyAccess(req.user, req.user.companyId);
        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const companyId = req.user.companyId;
        const targetId = req.params.userId;

        // Prevent deleting CEO
        const [u] = await db.execute('SELECT user_role FROM users WHERE user_id = ? AND company_id = ?', [targetId, companyId]);
        if (u.length === 0) return res.status(404).json({ error: 'Not found' });
        if (u[0].user_role && u[0].user_role.toLowerCase() === 'ceo') return res.status(400).json({ error: 'Cannot delete CEO' });

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();

            // Update tasks where user is the original assignee
            await conn.execute(
                'UPDATE tasks SET assigned_to = NULL WHERE assigned_to = ? AND company_id = ?',
                [targetId, companyId]
            );

            // Update tasks where user is the reassigned_to
            await conn.execute(
                'UPDATE tasks SET reassigned_to = NULL WHERE reassigned_to = ? AND company_id = ?',
                [targetId, companyId]
            );

            // Update tasks where user is the reassigned_by
            await conn.execute(
                'UPDATE tasks SET reassigned_by = NULL WHERE reassigned_by = ? AND company_id = ?',
                [targetId, companyId]
            );

            // DELETE notifications
            await conn.execute(
                'DELETE FROM notifications WHERE user_id = ? AND company_id = ?',
                [targetId, companyId]
            );

            // Delete user permissions
            await conn.execute(
                'DELETE FROM user_permissions WHERE user_id = ? AND company_id = ?',
                [targetId, companyId]
            );

            // Delete user departments
            await conn.execute(
                'DELETE FROM user_departments WHERE user_id = ? AND company_id = ?',
                [targetId, companyId]
            );

            // set reports_to null for children
            await conn.execute('UPDATE users SET reports_to = NULL WHERE reports_to = ? AND company_id = ?', [targetId, companyId]);

            // Now delete the user
            const [r] = await conn.execute('DELETE FROM users WHERE user_id = ? AND company_id = ?', [targetId, companyId]);

            if (r.affectedRows === 0) {
                await conn.rollback();
                return res.status(404).json({ error: 'Not found' });
            }

            await conn.commit();

            res.json({
                success: true,
                message: 'Member deleted successfully'
            });
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    } catch (err) {
        console.error('deleteMember error:', err);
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

async function getMemberPermissions(req, res) {
    try {
        const hasAccess = await checkHierarchyAccess(req.user, req.user.companyId);
        if (!hasAccess) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const companyId = req.user.companyId;
        const targetId = req.params.userId;

        const permissions = await getUserPermissions(targetId, companyId);
        res.json(permissions);
    } catch (err) {
        console.error('getMemberPermissions error:', err);
        res.status(500).json({ error: 'Failed to get member permissions' });
    }
}

// Get member departments
// In hierarchyController.js - Update getMemberDepartments function:

async function getMemberDepartments(req, res) {
    try {
        const companyId = req.user.companyId;
        const targetId = req.params.userId;
        const currentUserId = req.user.id;

        console.log('📋 Fetching departments for user:', targetId, 'requested by:', currentUserId);

        // Allow users to view their own departments without special permissions
        if (parseInt(targetId) !== parseInt(currentUserId)) {
            // If viewing someone else's departments, need hierarchy access
            const hasAccess = await checkHierarchyAccess(req.user, companyId);
            if (!hasAccess) {
                console.log('❌ Access denied: User cannot view others departments');
                return res.status(403).json({ error: 'Access denied' });
            }
        }

        const departments = await getUserDepartments(targetId, companyId);
        console.log('✅ Departments found:', departments.length);

        res.json(departments);
    } catch (err) {
        console.error('getMemberDepartments error:', err);
        res.status(500).json({ error: 'Failed to get member departments' });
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
    checkHierarchyStatus,
    getMemberPermissions,
    getUserPermissions,
    getMemberDepartments,
    getUserDepartments
};