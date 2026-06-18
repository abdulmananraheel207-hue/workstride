// src/controllers/departmentController.js
const db = require('../../db');

// Get all departments for company
async function getDepartments(req, res) {
    try {
        const companyId = req.user.companyId;

        const [departments] = await db.execute(
            `SELECT d.*, u.name as created_by_name,
                    (SELECT COUNT(*) FROM users WHERE department = d.name AND company_id = d.company_id) as member_count
             FROM departments d 
             LEFT JOIN users u ON d.created_by = u.user_id 
             WHERE d.company_id = ? 
             ORDER BY d.name`,
            [companyId]
        );

        res.json({
            success: true,
            data: departments
        });
    } catch (error) {
        console.error('Get departments error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch departments',
            error: error.message
        });
    }
}

// Create new department
async function createDepartment(req, res) {
    try {
        const companyId = req.user.companyId;
        const userId = req.user.id;
        const { name, description } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Department name is required'
            });
        }

        // Check if department already exists for this company
        const [existing] = await db.execute(
            'SELECT department_id FROM departments WHERE company_id = ? AND name = ?',
            [companyId, name.trim()]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Department with this name already exists'
            });
        }

        // Create new department
        const [result] = await db.execute(
            'INSERT INTO departments (company_id, name, description, created_by) VALUES (?, ?, ?, ?)',
            [companyId, name.trim(), description?.trim() || null, userId]
        );

        res.status(201).json({
            success: true,
            message: 'Department created successfully',
            data: {
                department_id: result.insertId,
                name: name.trim(),
                description: description?.trim() || null
            }
        });

    } catch (error) {
        console.error('Create department error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create department',
            error: error.message
        });
    }
}

// Update department
async function updateDepartment(req, res) {
    try {
        const companyId = req.user.companyId;
        const departmentId = req.params.id;
        const { name, description } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Department name is required'
            });
        }

        // Check if department exists and belongs to company
        const [existing] = await db.execute(
            'SELECT department_id FROM departments WHERE department_id = ? AND company_id = ?',
            [departmentId, companyId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Department not found'
            });
        }

        // Check for duplicate name
        const [duplicate] = await db.execute(
            'SELECT department_id FROM departments WHERE company_id = ? AND name = ? AND department_id != ?',
            [companyId, name.trim(), departmentId]
        );

        if (duplicate.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Another department with this name already exists'
            });
        }

        // Update department
        await db.execute(
            'UPDATE departments SET name = ?, description = ? WHERE department_id = ? AND company_id = ?',
            [name.trim(), description?.trim() || null, departmentId, companyId]
        );

        res.json({
            success: true,
            message: 'Department updated successfully'
        });

    } catch (error) {
        console.error('Update department error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update department',
            error: error.message
        });
    }
}

// Delete department
async function deleteDepartment(req, res) {
    try {
        const companyId = req.user.companyId;
        const departmentId = req.params.id;

        // Check if department exists and belongs to company
        const [existing] = await db.execute(
            'SELECT name FROM departments WHERE department_id = ? AND company_id = ?',
            [departmentId, companyId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Department not found'
            });
        }

        const departmentName = existing[0].name;

        // Check if any users are assigned to this department
        const [users] = await db.execute(
            'SELECT user_id FROM users WHERE company_id = ? AND department = ?',
            [companyId, departmentName]
        );

        if (users.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete department. ${users.length} user(s) are assigned to this department.`
            });
        }

        // Delete department
        await db.execute(
            'DELETE FROM departments WHERE department_id = ? AND company_id = ?',
            [departmentId, companyId]
        );

        res.json({
            success: true,
            message: 'Department deleted successfully'
        });

    } catch (error) {
        console.error('Delete department error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete department',
            error: error.message
        });
    }
}

module.exports = {
    getDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment
};