// src/controllers/roleController.js
const db = require('../../db');

// Get all roles for company
async function getRoles(req, res) {
    try {
        const companyId = req.user.companyId;

        const [roles] = await db.execute(
            `SELECT r.*, u.name as created_by_name,
                    (SELECT COUNT(*) FROM users WHERE role_id = r.role_id AND company_id = r.company_id) as member_count
             FROM roles r 
             LEFT JOIN users u ON r.created_by = u.user_id 
             WHERE r.company_id = ? 
             ORDER BY r.role_name`,
            [companyId]
        );

        res.json({
            success: true,
            data: roles
        });
    } catch (error) {
        console.error('Get roles error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch roles',
            error: error.message
        });
    }
}

// Create new role
async function createRole(req, res) {
    try {
        const companyId = req.user.companyId;
        const userId = req.user.id;
        const { role_name, description, role_level, permissions } = req.body;

        if (!role_name || !role_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Role name is required'
            });
        }

        // Check if role already exists for this company
        const [existing] = await db.execute(
            'SELECT role_id FROM roles WHERE company_id = ? AND role_name = ?',
            [companyId, role_name.trim()]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Role with this name already exists'
            });
        }

        // Create new role
        const [result] = await db.execute(
            'INSERT INTO roles (company_id, role_name, description, role_level, permissions, created_by) VALUES (?, ?, ?, ?, ?, ?)',
            [companyId, role_name.trim(), description?.trim() || null, role_level || 10, permissions || null, userId]
        );

        res.status(201).json({
            success: true,
            message: 'Role created successfully',
            data: {
                role_id: result.insertId,
                role_name: role_name.trim(),
                description: description?.trim() || null,
                role_level: role_level || 10,
                permissions: permissions || null
            }
        });

    } catch (error) {
        console.error('Create role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create role',
            error: error.message
        });
    }
}

// Update role
async function updateRole(req, res) {
    try {
        const companyId = req.user.companyId;
        const roleId = req.params.id;
        const { role_name, description, role_level, permissions } = req.body;

        if (!role_name || !role_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Role name is required'
            });
        }

        // Check if role exists and belongs to company
        const [existing] = await db.execute(
            'SELECT role_id FROM roles WHERE role_id = ? AND company_id = ?',
            [roleId, companyId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        // Check for duplicate name
        const [duplicate] = await db.execute(
            'SELECT role_id FROM roles WHERE company_id = ? AND role_name = ? AND role_id != ?',
            [companyId, role_name.trim(), roleId]
        );

        if (duplicate.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Another role with this name already exists'
            });
        }

        // Update role
        await db.execute(
            'UPDATE roles SET role_name = ?, description = ?, role_level = ?, permissions = ? WHERE role_id = ? AND company_id = ?',
            [role_name.trim(), description?.trim() || null, role_level || 10, permissions || null, roleId, companyId]
        );

        res.json({
            success: true,
            message: 'Role updated successfully'
        });

    } catch (error) {
        console.error('Update role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update role',
            error: error.message
        });
    }
}

// Delete role
async function deleteRole(req, res) {
    try {
        const companyId = req.user.companyId;
        const roleId = req.params.id;

        // Check if role exists and belongs to company
        const [existing] = await db.execute(
            'SELECT role_name FROM roles WHERE role_id = ? AND company_id = ?',
            [roleId, companyId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        const roleName = existing[0].role_name;

        // Check if any users are assigned to this role
        const [users] = await db.execute(
            'SELECT user_id FROM users WHERE company_id = ? AND role_id = ?',
            [companyId, roleId]
        );

        if (users.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete role. ${users.length} user(s) are assigned to this role.`
            });
        }

        // Delete role
        await db.execute(
            'DELETE FROM roles WHERE role_id = ? AND company_id = ?',
            [roleId, companyId]
        );

        res.json({
            success: true,
            message: 'Role deleted successfully'
        });

    } catch (error) {
        console.error('Delete role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete role',
            error: error.message
        });
    }
}

module.exports = {
    getRoles,
    createRole,
    updateRole,
    deleteRole
};