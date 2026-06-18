const db = require('../../db');

// Get department members count for CEO
async function getDepartmentMembers(req, res) {
    try {
        const { companyId } = req.user;

        const [rows] = await db.execute(
            `SELECT department, COUNT(*) as member_count 
             FROM users 
             WHERE company_id = ? AND department IS NOT NULL AND department != ''
             GROUP BY department`,
            [companyId]
        );

        res.json(rows);
    } catch (err) {
        console.error('getDepartmentMembers', err);
        res.status(500).json({ error: 'Failed to get department members' });
    }
}

// Get tasks by department for CEO
async function getTasksByDepartment(req, res) {
    try {
        const { companyId } = req.user;

        const [rows] = await db.execute(
            `SELECT u.department, COUNT(t.task_id) as task_count
             FROM tasks t
             JOIN users u ON t.assigned_to = u.user_id
             WHERE t.company_id = ? AND u.department IS NOT NULL AND u.department != ''
             GROUP BY u.department`,
            [companyId]
        );

        res.json(rows);
    } catch (err) {
        console.error('getTasksByDepartment', err);
        res.status(500).json({ error: 'Failed to get tasks by department' });
    }
}

// Get department members count for Manager/HOD
async function getMyDepartmentMembers(req, res) {
    try {
        const { companyId, department } = req.user;

        const [rows] = await db.execute(
            `SELECT COUNT(*) as member_count 
             FROM users 
             WHERE company_id = ? AND department = ?`,
            [companyId, department]
        );

        res.json(rows[0]);
    } catch (err) {
        console.error('getMyDepartmentMembers', err);
        res.status(500).json({ error: 'Failed to get department members' });
    }
}

// Get tasks status count for Manager/HOD
async function getDepartmentTasksStatus(req, res) {
    try {
        const { companyId, department, id: userId } = req.user;
        const role = (req.user.role || '').toLowerCase();

        let query = '';
        let params = [companyId, department];

        if (role === 'hod' || role === 'manager') {
            query = `
                SELECT status, COUNT(*) as task_count
                FROM tasks t
                JOIN users u ON t.assigned_to = u.user_id
                WHERE t.company_id = ? AND u.department = ?
                GROUP BY status
            `;
        } else {
            // For C-level, get all tasks in their department
            query = `
                SELECT status, COUNT(*) as task_count
                FROM tasks t
                JOIN users u ON t.assigned_to = u.user_id
                WHERE t.company_id = ? AND u.department = ?
                GROUP BY status
            `;
        }

        const [rows] = await db.execute(query, params);
        res.json(rows);
    } catch (err) {
        console.error('getDepartmentTasksStatus', err);
        res.status(500).json({ error: 'Failed to get department tasks status' });
    }
}

// Get employee tasks status count
async function getEmployeeTasksStatus(req, res) {
    try {
        const { companyId, id: userId } = req.user;

        const [rows] = await db.execute(
            `SELECT status, COUNT(*) as task_count
             FROM tasks 
             WHERE company_id = ? AND assigned_to = ?
             GROUP BY status`,
            [companyId, userId]
        );

        res.json(rows);
    } catch (err) {
        console.error('getEmployeeTasksStatus', err);
        res.status(500).json({ error: 'Failed to get employee tasks status' });
    }
}

module.exports = {
    getDepartmentMembers,
    getTasksByDepartment,
    getMyDepartmentMembers,
    getDepartmentTasksStatus,
    getEmployeeTasksStatus
};