import db from '../../db.js';
import { createNotification } from './notificationController.js';
import { format } from 'date-fns';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { isSubordinate, hasPermission } from '../utils/permissionUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 🔔 NOTIFICATION FUNCTIONS

const notifyCEOAboutTask = async (companyId, taskTitle, assignedToName, createdByName) => {
    try {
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

const notifyAssignedUser = async (companyId, assignedToUserId, taskTitle, createdByName) => {
    try {
        const title = 'New Task Assigned to You';
        const message = `You have been assigned task "${taskTitle}" by ${createdByName}`;

        await createNotification(companyId, assignedToUserId, title, message, 'task_assigned');
    } catch (error) {
        console.error('Notify assigned user error:', error);
    }
};

const notifyTaskCreator = async (companyId, createdByUserId, taskTitle, newStatus, updatedByName) => {
    try {
        const title = 'Task Status Updated';
        const message = `Task "${taskTitle}" status changed to ${newStatus} by ${updatedByName}`;

        await createNotification(companyId, createdByUserId, title, message, 'task_updated');
    } catch (error) {
        console.error('Notify task creator error:', error);
    }
};

// 🔧 UTILITY FUNCTIONS
function normalizeTime(time) {
    console.log('⏰ Normalizing time:', time, 'Type:', typeof time);

    if (!time || time === '' || time === null) {
        console.log('⏰ Time is empty, returning default');
        return '00:00:00';
    }

    if (typeof time === 'string') {
        let cleaned = time.trim();

        if (/^\d{2}:\d{2}:\d{2}$/.test(cleaned)) {
            return cleaned;
        }

        if (/^\d{1,2}:\d{2}$/.test(cleaned)) {
            const [hours, minutes] = cleaned.split(':');
            const paddedHours = hours.padStart(2, '0');
            const paddedMinutes = minutes.padStart(2, '0');
            return `${paddedHours}:${paddedMinutes}:00`;
        }

        if (/^\d{1,2}$/.test(cleaned)) {
            return `${cleaned.padStart(2, '0')}:00:00`;
        }
    }

    console.log('⏰ Could not normalize time, using default');
    return '00:00:00';
}

function normalizeDate(date) {
    console.log('📅 Normalizing date:', date);

    if (!date || date === '') return null;

    try {
        if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return date;
        }

        if (date.includes('T')) {
            return date.split('T')[0];
        }

        const parsedDate = new Date(date);
        if (isNaN(parsedDate.getTime())) {
            console.warn('⚠️ Invalid date format:', date);
            return null;
        }

        const year = parsedDate.getFullYear();
        const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
        const day = String(parsedDate.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;

    } catch (error) {
        console.error('❌ Date normalization error:', error);
        return null;
    }
}

async function hasSubordinates(companyId, userId) {
    try {
        const [subordinates] = await db.execute(
            'SELECT user_id FROM users WHERE company_id = ? AND reports_to = ? AND user_id != ?',
            [companyId, userId, userId]
        );
        return subordinates.length > 0;
    } catch (error) {
        console.error('Error checking subordinates:', error);
        return false;
    }
}

// Using isSubordinate from permissionUtils.js instead
// isSubordinate is already imported at the top of the file

// 🎯 MAIN CONTROLLER FUNCTIONS
async function listTasks(req, res) {
    try {
        const { id: userId, role, companyId, department } = req.user;
        const roleLower = (role || '').toLowerCase();

        if (roleLower === 'ceo' || roleLower === 'cto' || roleLower === 'cfo' || roleLower === 'coo') {
            const [rows] = await db.execute(
                `SELECT t.*, 
                    DATE_FORMAT(t.start_date, '%Y-%m-%d') as start_date,
                    TIME_FORMAT(t.start_time, '%H:%i:%s') as start_time,
                    DATE_FORMAT(t.end_date, '%Y-%m-%d') as end_date,
                    TIME_FORMAT(t.end_time, '%H:%i:%s') as end_time,
                    t.completed_at,
                    creator.name AS created_by,
                    creator.user_email AS assigned_by_email,
                    assignee.name AS assigned_to_name,
                    assignee.user_email AS assigned_to_email
                 FROM tasks t 
                 LEFT JOIN users creator ON t.created_by = creator.user_id
                 LEFT JOIN users assignee ON t.assigned_to = assignee.user_id 
                 WHERE t.company_id = ? 
                 ORDER BY t.created_at DESC`,
                [companyId]
            );
            console.log('📥 CEO/CTO Tasks Sample:', rows[0]);
            return res.json(rows);
        }

        if (roleLower === 'manager' || roleLower === 'hod') {
            const [rows] = await db.execute(
                `SELECT t.*,
                    DATE_FORMAT(t.start_date, '%Y-%m-%d') as start_date,
                    TIME_FORMAT(t.start_time, '%H:%i:%s') as start_time,
                    DATE_FORMAT(t.end_date, '%Y-%m-%d') as end_date,
                    TIME_FORMAT(t.end_time, '%H:%i:%s') as end_time,
                    t.completed_at,
                    creator.name AS created_by_name,
                    creator.user_email AS assigned_by_email,
                    assignee.name AS assigned_to_name,
                    assignee.user_email AS assigned_to_email
                 FROM tasks t 
                 LEFT JOIN users creator ON t.created_by = creator.user_id
                 LEFT JOIN users assignee ON t.assigned_to = assignee.user_id 
                 WHERE t.company_id = ? AND (t.created_by = ? OR t.assigned_to IN (SELECT user_id FROM users WHERE department = ? AND company_id = ?)) 
                 ORDER BY t.created_at DESC`,
                [companyId, userId, department, companyId]
            );
            console.log('📥 Manager Tasks Sample:', rows[0]);
            return res.json(rows);
        }

        const [rows] = await db.execute(
            `SELECT t.*,
                DATE_FORMAT(t.start_date, '%Y-%m-%d') as start_date,
                TIME_FORMAT(t.start_time, '%H:%i:%s') as start_time,
                DATE_FORMAT(t.end_date, '%Y-%m-%d') as end_date,
                TIME_FORMAT(t.end_time, '%H:%i:%s') as end_time,
                t.completed_at,
                creator.name AS created_by_name,
                creator.user_email AS assigned_by_email,
                assignee.name AS assigned_to_name,
                assignee.user_email AS assigned_to_email
             FROM tasks t 
             LEFT JOIN users creator ON t.created_by = creator.user_id
             LEFT JOIN users assignee ON t.assigned_to = assignee.user_id 
             WHERE t.company_id = ? AND t.assigned_to = ? 
             ORDER BY t.created_at DESC`,
            [companyId, userId]
        );
        console.log('📥 Employee Tasks Sample:', rows[0]);
        return res.json(rows);
    } catch (err) {
        console.error('listTasks error:', err);
        res.status(500).json({ error: 'Failed to get tasks' });
    }
}

async function reassignTask(req, res) {
    try {
        const { id } = req.params;
        const { assigned_to } = req.body;
        const companyId = req.user.companyId;
        const reassignedBy = req.user.id;
        const userRole = req.user.role;
        const roleLower = (userRole || '').toLowerCase();
        const isCEO = roleLower === 'ceo';

        if (!assigned_to) {
            return res.status(400).json({ error: 'assigned_to is required' });
        }

        // Get current task details
        const [taskRows] = await db.execute(
            'SELECT * FROM tasks WHERE task_id = ? AND company_id = ?',
            [id, companyId]
        );

        if (taskRows.length === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }

        const task = taskRows[0];

        // Check if user has permission to reassign this task
        const canReassign = await hasPermission(companyId, reassignedBy, userRole, 'reassign_task', {
            createdBy: task.created_by,
            assignedTo: task.assigned_to,
            newAssigneeId: assigned_to
        });

        if (!canReassign && !isCEO) {
            return res.status(403).json({ 
                error: 'You do not have permission to reassign this task or cannot reassign to the selected user' 
            });
        }

        // Store original assigned_to if this is first reassignment
        const originalAssignedTo = task.original_assigned_to || task.assigned_to;

        // Update task with reassignment info
        const [result] = await db.execute(
            `UPDATE tasks 
             SET assigned_to = ?,
                 reassigned_to = ?,
                 reassigned_by = ?,
                 reassigned_at = NOW(),
                 original_assigned_to = ?
             WHERE task_id = ? AND company_id = ?`,
            [assigned_to, assigned_to, reassignedBy, originalAssignedTo, id, companyId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Get names for notifications
        const [reassigner] = await db.execute(
            'SELECT name FROM users WHERE user_id = ?',
            [reassignedBy]
        );
        const [newAssignee] = await db.execute(
            'SELECT name FROM users WHERE user_id = ?',
            [assigned_to]
        );

        const reassignerName = reassigner[0]?.name || 'Unknown';
        const newAssigneeName = newAssignee[0]?.name || 'Unknown';

        // Notify new assignee
        await createNotification(
            companyId,
            assigned_to,
            'Task Reassigned to You',
            `Task "${task.title}" has been reassigned to you by ${reassignerName}`,
            'task_reassigned',
            'task',
            id
        );

        // Notify original creator
        if (task.created_by && task.created_by !== reassignedBy) {
            await createNotification(
                companyId,
                task.created_by,
                'Task Reassigned',
                `Task "${task.title}" has been reassigned to ${newAssigneeName} by ${reassignerName}`,
                'task_reassigned',
                'task',
                id
            );
        }

        // Notify CEO if reassigner is not CEO
        if (!isCLevel) {
            await notifyCEOAboutTask(companyId, task.title, newAssigneeName, reassignerName);
        }

        console.log('✅ Task reassigned:', id);
        res.json({ message: 'Task reassigned successfully' });

    } catch (err) {
        console.error('reassignTask error:', err);
        res.status(500).json({ error: 'Failed to reassign task' });
    }
}

async function getTasksForUserId(req, res) {
    try {
        const { userId } = req.params;
        const { companyId } = req.user;
        const [rows] = await db.execute(
            `SELECT *,
                DATE_FORMAT(start_date, '%Y-%m-%d') as start_date,
                TIME_FORMAT(start_time, '%H:%i:%s') as start_time,
                DATE_FORMAT(end_date, '%Y-%m-%d') as end_date,
                TIME_FORMAT(end_time, '%H:%i:%s') as end_time
             FROM tasks 
             WHERE company_id = ? AND assigned_to = ? 
             ORDER BY created_at DESC`,
            [companyId, userId]
        );
        res.json(rows);
    } catch (err) {
        console.error('getTasksForUserId error:', err);
        res.status(500).json({ error: 'Failed' });
    }
}

async function createTask(req, res) {
    try {
        let {
            title,
            description,
            assigned_to,
            priority,
            start_date,
            start_time,
            end_date,
            end_time,
            project_id, // ADD THIS - project_id from frontend
            fileUrl,
            fileName
        } = req.body;

        const created_by = req.user.id;
        const company_id = req.user.companyId;
        const userRole = req.user.role;

        console.log('🚀 CREATE TASK - Received project_id:', project_id); // DEBUG LOG
        console.log('📅 CREATE - Raw received:', { start_date, start_time, end_date, end_time, project_id });

        // Normalize date and time
        start_date = normalizeDate(start_date);
        end_date = normalizeDate(end_date);
        start_time = normalizeTime(start_time);
        end_time = normalizeTime(end_time);

        console.log('📅 CREATE - After normalize:', { start_date, start_time, end_date, end_time, project_id });

        // Convert undefined → null
        title = title ?? null;
        description = description ?? null;
        assigned_to = assigned_to ?? null;
        priority = priority ?? null;
        project_id = project_id ?? null; // ADD THIS

        if (!title) return res.status(400).json({ error: "title required" });

        // If file exists, add file reference to description
        let finalDescription = description || '';
        if (fileUrl && fileName) {
            const fileReference = `[FILE:${fileUrl}:${fileName}]`;
            if (finalDescription) {
                finalDescription += ` ${fileReference}`;
            } else {
                finalDescription = fileReference;
            }
            console.log('📁 File reference added to task description');
        }

        const roleLower = (userRole || "").toLowerCase();
        const isCLevel = ["ceo", "cto", "cfo", "coo"].includes(roleLower);
        
        // Check if user has permission to create tasks
        const canCreateTask = await hasPermission(company_id, created_by, userRole, 'create_task');
        if (!canCreateTask && roleLower !== 'ceo') {
            return res.status(403).json({ error: "You do not have permission to create tasks" });
        }

        if (assigned_to && !isCLevel) {
            const allowed = await isSubordinate(company_id, created_by, assigned_to);
            if (!allowed) {
                return res.status(403).json({ error: "Cannot assign tasks to upper hierarchy" });
            }
        }

        // 🔥 FIXED INSERT QUERY - Include project_id
        const [result] = await db.execute(
            `INSERT INTO tasks 
             (company_id, title, description, assigned_to, created_by, priority, status, start_date, start_time, end_date, end_time, project_id) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                company_id,
                title,
                finalDescription,
                assigned_to,
                created_by,
                priority || 'medium',
                'pending',
                start_date,
                start_time,
                end_date,
                end_time,
                project_id // ADD THIS PARAMETER
            ]
        );

        console.log('✅ Task created with ID:', result.insertId, 'and project_id:', project_id);

        // 🔔 SEND NOTIFICATIONS
        try {
            // Get user details for notification
            const [creator] = await db.execute(
                'SELECT name FROM users WHERE user_id = ?',
                [created_by]
            );
            const [assignee] = await db.execute(
                'SELECT name FROM users WHERE user_id = ?',
                [assigned_to]
            );

            const creatorName = creator[0]?.name || 'Unknown';
            const assigneeName = assignee[0]?.name || 'Unknown';

            // Notify CEO about all tasks
            await notifyCEOAboutTask(company_id, title, assigneeName, creatorName);

            // Notify assigned user
            if (assigned_to) {
                await notifyAssignedUser(company_id, assigned_to, title, creatorName);
            }

            console.log('🔔 Notifications sent successfully');

        } catch (notificationError) {
            console.error('Notification error (non-critical):', notificationError);
            // Don't fail the task creation if notifications fail
        }

        return res.status(201).json({
            message: "Task created",
            taskId: result.insertId,
            success: true
        });

    } catch (err) {
        console.error("createTask error:", err);
        return res.status(500).json({ error: "Server error" });
    }
}

async function updateTask(req, res) {
    try {
        const { id } = req.params;
        let {
            title,
            description,
            assigned_to,
            priority,
            status,
            start_date,
            start_time,
            end_date,
            end_time,
            project_id,
            fileUrl,
            fileName
        } = req.body;

        const companyId = req.user.companyId;
        const userId = req.user.id;
        const userRole = req.user.role?.toLowerCase();
        const isCLevel = ['ceo', 'cto', 'cfo', 'coo'].includes(userRole);

        console.log('🚀 UPDATE TASK - User:', { userId, userRole, taskId: id });

        // Get old task data for comparison and permission check
        const [oldTask] = await db.execute(
            'SELECT * FROM tasks WHERE task_id = ? AND company_id = ?',
            [id, companyId]
        );

        if (oldTask.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Task not found'
            });
        }

        const task = oldTask[0];
        const oldStatus = task.status;
        const wasCompleted = task.completed_at !== null;

        // Check if user can update this task
        const canUpdate = await canUserUpdateTask(userId, userRole, task, companyId, req.body);

        if (!canUpdate) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only update tasks you created or tasks assigned to you (status only).'
            });
        }

        // If file exists, add file reference to description
        let finalDescription = description || '';
        if (fileUrl && fileName) {
            const fileReference = `[FILE:${fileUrl}:${fileName}]`;
            if (finalDescription) {
                finalDescription += ` ${fileReference}`;
            } else {
                finalDescription = fileReference;
            }
            console.log('📁 File reference added to task description');
        }

        // Convert undefined to null and normalize
        title = title !== undefined ? title : null;
        assigned_to = assigned_to !== undefined ? assigned_to : null;
        priority = priority !== undefined ? priority : null;
        status = status !== undefined ? status : null;
        project_id = project_id !== undefined ? project_id : null;

        // Normalize dates and times only if they're provided
        if (start_date !== undefined && start_date !== null) {
            start_date = normalizeDate(start_date);
        } else {
            start_date = null;
        }

        if (end_date !== undefined && end_date !== null) {
            end_date = normalizeDate(end_date);
        } else {
            end_date = null;
        }

        if (start_time !== undefined && start_time !== null) {
            start_time = normalizeTime(start_time);
        } else {
            start_time = null;
        }

        if (end_time !== undefined && end_time !== null) {
            end_time = normalizeTime(end_time);
        } else {
            end_time = null;
        }

        console.log('📅 UPDATE - After normalize:', { start_date, start_time, end_date, end_time, project_id });

        // Check assignment permissions (only for senior roles or task creator)
        if (assigned_to && assigned_to !== task.assigned_to) {
            if (!isCLevel && task.created_by !== userId) {
                return res.status(403).json({
                    success: false,
                    error: 'Cannot reassign tasks. Only task creator or senior roles can reassign tasks.'
                });
            }

            if (assigned_to && !isCLevel) {
                const allowed = await isSubordinate(companyId, userId, assigned_to);
                if (!allowed) {
                    return res.status(403).json({
                        success: false,
                        error: 'Cannot assign tasks to upper hierarchy'
                    });
                }
            }
        }

        // Normalize status
        if (typeof status === 'string') {
            const normalized = status.toLowerCase();
            if (normalized === 'pending') status = 'pending';
            else if (normalized === 'in-progress' || normalized === 'in progress') status = 'in-progress';
            else if (normalized === 'completed' || normalized === 'complete') status = 'completed';
            else status = 'pending';
        }

        // 🕒 TRACK COMPLETION TIME
        let completedAtValue = null;
        if (status === 'completed' && oldStatus !== 'completed') {
            // Task just got completed, set timestamp
            completedAtValue = new Date();
            console.log('✅ Task completed at:', completedAtValue);
        } else if (status !== 'completed' && oldStatus === 'completed') {
            // Task was uncompleted, clear timestamp
            completedAtValue = null;
            console.log('🔄 Task uncompleted, clearing timestamp');
        }

        // Update query with completion tracking and project_id
        let updateQuery;
        let updateParams;

        if (completedAtValue !== null || (status !== 'completed' && wasCompleted)) {
            // Update with completed_at modification
            updateQuery = `UPDATE tasks 
             SET title = COALESCE(?, title), 
                 description = COALESCE(?, description), 
                 assigned_to = COALESCE(?, assigned_to), 
                 priority = COALESCE(?, priority), 
                 status = COALESCE(?, status), 
                 start_date = COALESCE(?, start_date), 
                 start_time = COALESCE(?, start_time),
                 end_date = COALESCE(?, end_date),
                 end_time = COALESCE(?, end_time),
                 project_id = COALESCE(?, project_id),
                 completed_at = ?
             WHERE task_id = ? AND company_id = ?`;
            updateParams = [
                title,
                finalDescription,
                assigned_to,
                priority,
                status,
                start_date,
                start_time,
                end_date,
                end_time,
                project_id,
                completedAtValue,
                id,
                companyId
            ];
        } else {
            // Normal update without touching completed_at
            updateQuery = `UPDATE tasks 
             SET title = COALESCE(?, title), 
                 description = COALESCE(?, description), 
                 assigned_to = COALESCE(?, assigned_to), 
                 priority = COALESCE(?, priority), 
                 status = COALESCE(?, status), 
                 start_date = COALESCE(?, start_date), 
                 start_time = COALESCE(?, start_time),
                 end_date = COALESCE(?, end_date),
                 end_time = COALESCE(?, end_time),
                 project_id = COALESCE(?, project_id)
             WHERE task_id = ? AND company_id = ?`;
            updateParams = [
                title,
                finalDescription,
                assigned_to,
                priority,
                status,
                start_date,
                start_time,
                end_date,
                end_time,
                project_id,
                id,
                companyId
            ];
        }

        const [result] = await db.execute(updateQuery, updateParams);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: 'Task not found'
            });
        }

        // 🔔 NOTIFY ABOUT STATUS CHANGES
        if (status && status !== oldStatus) {
            try {
                const [updater] = await db.execute(
                    'SELECT name FROM users WHERE user_id = ?',
                    [userId]
                );

                await notifyTaskCreator(
                    companyId,
                    task.created_by,
                    task.title,
                    status,
                    updater[0]?.name || 'Unknown'
                );

                console.log('🔔 Status change notification sent');
            } catch (notificationError) {
                console.error('Status notification error:', notificationError);
            }
        }

        console.log('✅ Task updated:', id, 'by user:', userId);

        res.json({
            success: true,
            message: 'Task updated successfully',
            data: {
                task_id: id,
                project_id: project_id
            }
        });
    } catch (err) {
        console.error('updateTask error:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to update task'
        });
    }
}

// Permission check function for updates
async function canUserUpdateTask(userId, userRole, task, companyId, updateData) {
    // Check if only status is being updated
    const isOnlyStatusUpdate =
        updateData.status &&
        !updateData.title &&
        !updateData.description &&
        !updateData.assigned_to &&
        !updateData.priority &&
        !updateData.start_date &&
        !updateData.end_date &&
        !updateData.project_id;

    return await hasPermission(companyId, userId, userRole, 'edit_task', {
        createdBy: task.created_by,
        assignedTo: task.assigned_to,
        statusOnly: isOnlyStatusUpdate
    });
}

async function deleteTask(req, res) {
    try {
        const { id } = req.params;
        const companyId = req.user.companyId;
        const userId = req.user.id;
        const userRole = req.user.role?.toLowerCase();

        console.log('🔍 DELETE TASK - User:', { userId, userRole, taskId: id });

        // First, get the task details to check permissions
        const [taskRows] = await db.execute(
            `SELECT t.*, creator.name as created_by_name 
             FROM tasks t 
             LEFT JOIN users creator ON t.created_by = creator.user_id 
             WHERE t.task_id = ? AND t.company_id = ?`,
            [id, companyId]
        );

        if (taskRows.length === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }

        const task = taskRows[0];

        // Check if user can delete this task
        const canDelete = await canUserDeleteTask(userId, userRole, task, companyId);

        if (!canDelete) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only delete tasks you created, or you need senior role permissions.'
            });
        }

        // If all checks pass, delete the task
        const [result] = await db.execute(
            'DELETE FROM tasks WHERE task_id = ? AND company_id = ?',
            [id, companyId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }

        console.log('✅ Task deleted by user:', userId);
        res.json({
            success: true,
            message: 'Task deleted successfully'
        });

    } catch (err) {
        console.error('deleteTask error:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to delete task'
        });
    }
}

// Permission check function for deleting tasks
async function canUserDeleteTask(userId, userRole, task, companyId) {
    return await hasPermission(companyId, userId, userRole, 'delete_task', {
        createdBy: task.created_by,
        assignedTo: task.assigned_to
    });
}
export {
    listTasks,
    getTasksForUserId,
    createTask,
    updateTask,
    deleteTask,
    reassignTask
};