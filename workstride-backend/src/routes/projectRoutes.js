import express from 'express';
import db from '../../db.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get all projects (with filters based on role)
router.get('/', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;
        const userRole = req.user.role?.toLowerCase();

        let query = `
            SELECT p.*, 
                   u.name as created_by_name,
                   GROUP_CONCAT(DISTINCT pm.user_id) as member_ids,
                   COUNT(DISTINCT t.task_id) as task_count
            FROM projects p
            LEFT JOIN users u ON p.created_by = u.user_id
            LEFT JOIN project_members pm ON p.project_id = pm.project_id
            LEFT JOIN tasks t ON p.project_id = t.project_id
            WHERE p.company_id = ?
        `;

        let queryParams = [companyId];

        // Filter based on role
        if (userRole !== 'ceo') {
            query += ` AND (p.created_by = ? OR pm.user_id = ?)`;
            queryParams.push(userId, userId);
        }

        query += ` GROUP BY p.project_id ORDER BY p.created_at DESC`;

        const [projects] = await db.execute(query, queryParams);

        // Get member details for each project
        const projectsWithMembers = await Promise.all(
            projects.map(async (project) => {
                const [members] = await db.execute(`
                    SELECT u.user_id, u.name, u.user_email, u.user_role, pm.role as project_role
                    FROM project_members pm
                    JOIN users u ON pm.user_id = u.user_id
                    WHERE pm.project_id = ?
                `, [project.project_id]);

                return {
                    ...project,
                    members: members,
                    member_ids: project.member_ids ? project.member_ids.split(',').map(Number) : []
                };
            })
        );

        res.json({
            success: true,
            data: projectsWithMembers
        });

    } catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching projects'
        });
    }
});

// Create new project
router.post('/', auth, async (req, res) => {
    try {
        const { project_name, description, start_date, start_time, end_date, end_time, status, members, department } = req.body;
        const userId = req.user.id;
        const companyId = req.user.companyId;
        const userRole = req.user.role;
        const userDepartment = req.user.department;
        
        // Import permission utilities
        const { hasPermission, isDepartmentHead } = await import('../utils/permissionUtils.js');
        
        // Check if user can create projects based on hierarchy and department
        const canCreateProject = await hasPermission(companyId, userId, userRole, 'create_project');
        const isCEO = (userRole || '').toLowerCase() === 'ceo';
        
        if (!canCreateProject && !isCEO) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You do not have permission to create projects.'
            });
        }
        
        // If not CEO, ensure project is created within user's department
        if (!isCEO && department && department !== userDepartment) {
            return res.status(403).json({
                success: false,
                message: 'You can only create projects within your own department.'
            });
        }

        if (!project_name) {
            return res.status(400).json({
                success: false,
                message: 'Project name is required'
            });
        }

        // Insert project - ADD STATUS
        const [result] = await db.execute(`
            INSERT INTO projects (project_name, description, start_date, start_time, end_date, end_time, status, created_by, company_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [project_name, description, start_date, start_time, end_date, end_time, status, userId, companyId]);

        const projectId = result.insertId;

        // Add creator as project manager
        await db.execute(`
            INSERT INTO project_members (project_id, user_id, role)
            VALUES (?, ?, 'manager')
        `, [projectId, userId]);

        // Add other members
        if (members && members.length > 0) {
            // Use individual inserts to handle UNIQUE constraint gracefully
            for (const memberId of members) {
                try {
                    await db.execute(`
                        INSERT INTO project_members (project_id, user_id, role)
                        VALUES (?, ?, 'member')
                    `, [projectId, memberId]);
                } catch (error) {
                    // Ignore duplicate entry errors (user already added)
                    if (error.code !== 'ER_DUP_ENTRY') {
                        throw error;
                    }
                }
            }
        }

        // Get created project with members
        const [newProject] = await db.execute(`
            SELECT p.*, u.name as created_by_name
            FROM projects p
            LEFT JOIN users u ON p.created_by = u.user_id
            WHERE p.project_id = ?
        `, [projectId]);

        const [projectMembers] = await db.execute(`
            SELECT u.user_id, u.name, u.user_email, u.user_role, pm.role as project_role
            FROM project_members pm
            JOIN users u ON pm.user_id = u.user_id
            WHERE pm.project_id = ?
        `, [projectId]);

        res.json({
            success: true,
            message: 'Project created successfully',
            data: {
                ...newProject[0],
                members: projectMembers,
                task_count: 0
            }
        });

    } catch (error) {
        console.error('Error creating project:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating project'
        });
    }
});

// Get project members for task assignment
router.get('/:id/members', auth, async (req, res) => {
    try {
        const projectId = req.params.id;
        const userId = req.user.id;
        const userRole = req.user.role?.toLowerCase();

        // Check access
        if (userRole !== 'ceo') {
            const [memberCheck] = await db.execute(`
                SELECT 1 FROM project_members 
                WHERE project_id = ? AND user_id = ?
            `, [projectId, userId]);

            const [creatorCheck] = await db.execute(`
                SELECT 1 FROM projects 
                WHERE project_id = ? AND created_by = ?
            `, [projectId, userId]);

            if (memberCheck.length === 0 && creatorCheck.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied to this project'
                });
            }
        }

        // Get project members
        const [members] = await db.execute(`
            SELECT u.user_id, u.name, u.user_email, u.user_role
            FROM project_members pm
            JOIN users u ON pm.user_id = u.user_id
            WHERE pm.project_id = ?
            ORDER BY u.name
        `, [projectId]);

        res.json({
            success: true,
            data: members
        });

    } catch (error) {
        console.error('Error fetching project members:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching project members'
        });
    }
});

// Get project by ID - UPDATED VERSION
router.get('/:id', auth, async (req, res) => {
    try {
        const projectId = req.params.id;
        const userId = req.user.id;
        const userRole = req.user.role?.toLowerCase();

        console.log('🔍 Fetching project:', projectId); // DEBUG

        // Get project details
        const [projects] = await db.execute(`
            SELECT p.*, u.name as created_by_name
            FROM projects p
            LEFT JOIN users u ON p.created_by = u.user_id
            WHERE p.project_id = ?
        `, [projectId]);

        if (projects.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const project = projects[0];

        // Check access (CEO can see all, others only if they are members)
        if (userRole !== 'ceo') {
            const [memberCheck] = await db.execute(`
                SELECT 1 FROM project_members 
                WHERE project_id = ? AND user_id = ?
            `, [projectId, userId]);

            if (memberCheck.length === 0 && project.created_by !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied to this project'
                });
            }
        }

        // Get project members
        const [members] = await db.execute(`
            SELECT u.user_id, u.name, u.user_email, u.user_role, pm.role as project_role
            FROM project_members pm
            JOIN users u ON pm.user_id = u.user_id
            WHERE pm.project_id = ?
        `, [projectId]);

        // Get project tasks - FIXED QUERY
        const [tasks] = await db.execute(`
            SELECT 
                t.*, 
                u.name as assigned_user_name,
                u.user_email as assigned_user_email,
                u.user_role as assigned_user_role
            FROM tasks t
            LEFT JOIN users u ON t.assigned_to = u.user_id
            WHERE t.project_id = ?
            ORDER BY t.created_at DESC
        `, [projectId]);

        console.log('📋 Tasks found:', tasks.length); // DEBUG

        res.json({
            success: true,
            data: {
                ...project,
                members: members,
                tasks: tasks || [] // Ensure tasks is always an array
            }
        });

    } catch (error) {
        console.error('Error fetching project:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching project'
        });
    }
});

// Update project status
router.put('/:id/status', auth, async (req, res) => {
    try {
        const projectId = req.params.id;
        const { status } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role?.toLowerCase();

        // Validate status
        const validStatuses = ['planning', 'active', 'on-hold', 'completed'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be: planning, active, on-hold, or completed'
            });
        }

        // Check if user can update project (creator or senior role)
        const [project] = await db.execute(`
            SELECT created_by FROM projects WHERE project_id = ?
        `, [projectId]);

        if (project.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const seniorRoles = ['ceo', 'cto', 'cfo', 'coo', 'manager', 'director', 'supervisor'];
        const canEdit = seniorRoles.includes(userRole) || project[0].created_by === userId;

        if (!canEdit) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only project creator or senior roles can update project status'
            });
        }

        // Update project status
        await db.execute(`
            UPDATE projects 
            SET status = ?, updated_at = CURRENT_TIMESTAMP 
            WHERE project_id = ?
        `, [status, projectId]);

        res.json({
            success: true,
            message: 'Project status updated successfully',
            data: { project_id: projectId, status }
        });

    } catch (error) {
        console.error('Error updating project status:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating project status'
        });
    }
});

// Update project details
router.put('/:id', auth, async (req, res) => {
    try {
        const projectId = req.params.id;
        const { project_name, description, start_date, start_time, end_date, end_time, members } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role?.toLowerCase();

        // Check if user can update project
        const [project] = await db.execute(`
            SELECT created_by FROM projects WHERE project_id = ?
        `, [projectId]);

        if (project.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const seniorRoles = ['ceo', 'cto', 'cfo', 'coo', 'manager', 'director', 'supervisor'];
        const canEdit = seniorRoles.includes(userRole) || project[0].created_by === userId;

        if (!canEdit) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only project creator or senior roles can update projects'
            });
        }

        if (!project_name) {
            return res.status(400).json({
                success: false,
                message: 'Project name is required'
            });
        }

        // Update project details
        await db.execute(`
            UPDATE projects 
            SET project_name = ?, description = ?, start_date = ?, start_time = ?, 
                end_date = ?, end_time = ?, updated_at = CURRENT_TIMESTAMP 
            WHERE project_id = ?
        `, [project_name, description, start_date, start_time, end_date, end_time, projectId]);

        // Update project members if provided
        if (members && Array.isArray(members)) {
            // Remove existing members (except creator)
            await db.execute(`
                DELETE FROM project_members 
                WHERE project_id = ? AND user_id != ? AND role != 'manager'
            `, [projectId, userId]);

            // Add new members
            if (members.length > 0) {
                for (const memberId of members) {
                    try {
                        await db.execute(`
                            INSERT INTO project_members (project_id, user_id, role)
                            VALUES (?, ?, 'member')
                            ON DUPLICATE KEY UPDATE role = 'member'
                        `, [projectId, memberId]);
                    } catch (error) {
                        // Ignore duplicate errors
                        if (error.code !== 'ER_DUP_ENTRY') {
                            throw error;
                        }
                    }
                }
            }
        }

        // Get updated project with members
        const [updatedProject] = await db.execute(`
            SELECT p.*, u.name as created_by_name
            FROM projects p
            LEFT JOIN users u ON p.created_by = u.user_id
            WHERE p.project_id = ?
        `, [projectId]);

        const [projectMembers] = await db.execute(`
            SELECT u.user_id, u.name, u.user_email, u.user_role, pm.role as project_role
            FROM project_members pm
            JOIN users u ON pm.user_id = u.user_id
            WHERE pm.project_id = ?
        `, [projectId]);

        const [taskCount] = await db.execute(`
            SELECT COUNT(*) as count FROM tasks WHERE project_id = ?
        `, [projectId]);

        res.json({
            success: true,
            message: 'Project updated successfully',
            data: {
                ...updatedProject[0],
                members: projectMembers,
                task_count: taskCount[0].count
            }
        });

    } catch (error) {
        console.error('Error updating project:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating project'
        });
    }
});

// Delete project
router.delete('/:id', auth, async (req, res) => {
    try {
        const projectId = req.params.id;
        const userId = req.user.id;
        const userRole = req.user.role?.toLowerCase();

        // Check if user can delete project
        const [project] = await db.execute(`
            SELECT created_by FROM projects WHERE project_id = ?
        `, [projectId]);

        if (project.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        const seniorRoles = ['ceo', 'cto', 'cfo', 'coo'];
        const canDelete = seniorRoles.includes(userRole) || project[0].created_by === userId;

        if (!canDelete) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only project creator or C-level executives can delete projects'
            });
        }

        // Delete project (cascade will handle project_members and tasks with project_id set to null)
        await db.execute(`DELETE FROM projects WHERE project_id = ?`, [projectId]);

        res.json({
            success: true,
            message: 'Project deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting project:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting project'
        });
    }
});

export default router;