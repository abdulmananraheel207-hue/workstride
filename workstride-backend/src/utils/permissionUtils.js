// src/utils/permissionUtils.js
const db = require('../../db.js');

/**
 * Check if a user is a subordinate of another user
 * @param {number} companyId - Company ID
 * @param {number} managerId - ID of the potential manager
 * @param {number} subordinateId - ID of the potential subordinate
 * @returns {Promise<boolean>} - True if subordinate reports to manager (directly or indirectly)
 */
async function isSubordinate(companyId, managerId, subordinateId) {
    if (managerId === subordinateId) return false;
    
    // Get the reports_to chain for the subordinate
    const query = `
        WITH RECURSIVE subordinates AS (
            SELECT id, reports_to
            FROM users
            WHERE id = ? AND company_id = ?
            
            UNION ALL
            
            SELECT u.id, u.reports_to
            FROM users u
            JOIN subordinates s ON u.id = s.reports_to
            WHERE u.company_id = ?
        )
        SELECT * FROM subordinates WHERE id = ?;
    `;
    
    try {
        const results = await db.query(query, [subordinateId, companyId, companyId, managerId]);
        return results.length > 0;
    } catch (error) {
        console.error('Error checking subordinate relationship:', error);
        return false;
    }
}

/**
 * Get the hierarchy level of a user
 * @param {number} companyId - The company ID
 * @param {number} userId - The user ID
 * @returns {Promise<number>} - The hierarchy level (0 for CEO, higher numbers for lower levels)
 */
async function getUserHierarchyLevel(companyId, userId) {
    try {
        const [rows] = await db.execute(
            'SELECT hierarchy_level FROM users WHERE user_id = ? AND company_id = ?',
            [userId, companyId]
        );

        if (rows.length === 0) return -1;
        return rows[0].hierarchy_level || 0;
    } catch (error) {
        console.error('Error getting user hierarchy level:', error);
        return -1;
    }
}

/**
 * Check if a user has permission to perform an action based on role and hierarchy
 * @param {number} companyId - The company ID
 * @param {number} userId - The user ID
 * @param {string} userRole - The user's role
 * @param {string} action - The action to check permission for
 * @param {Object} targetData - Data about the target of the action
 * @returns {Promise<boolean>} - True if the user has permission
 */
async function hasPermission(companyId, userId, userRole, action, targetData = {}) {
    const roleLower = (userRole || '').toLowerCase();
    
    // Check if user is CEO or has delegated CEO permissions
    if (roleLower === 'ceo') return true;
    
    // Check for delegated CEO permissions
    try {
        const query = 'SELECT has_ceo_permissions FROM users WHERE user_id = ? AND company_id = ?';
        const [rows] = await db.execute(query, [userId, companyId]);
        
        if (rows.length > 0 && rows[0].has_ceo_permissions === 1) {
            return true; // User has delegated CEO permissions
        }
    } catch (error) {
        console.error('Error checking delegated permissions:', error);
    }
    
    // Check specific permissions based on action
    switch (action) {
        case 'create_task':
            // Only users with subordinates can create tasks
            return await hasSubordinates(companyId, userId);
            
        case 'edit_task':
            // Users can edit tasks they created or are assigned to them
            return targetData.createdBy === userId || 
                  (targetData.assignedTo === userId && targetData.statusOnly === true);
            
        case 'delete_task':
            // Users can only delete tasks they created
            return targetData.createdBy === userId;
            
        case 'reassign_task':
            // Users can reassign tasks they created or tasks assigned to them, but only to their subordinates
            if (targetData.createdBy !== userId && targetData.assignedTo !== userId) {
                return false;
            }
            return await isSubordinate(companyId, userId, targetData.newAssigneeId);
            
        case 'create_project':
            // Only department heads or higher can create projects
            return ['department_head', 'director', 'vp'].includes(roleLower) || 
                  await isDepartmentHead(companyId, userId);
            
        case 'create_announcement':
            // Only users with subordinates can create announcements
            return await hasSubordinates(companyId, userId);
            
        case 'manage_users':
            // Only department heads or higher can manage users
            return ['department_head', 'director', 'vp'].includes(roleLower) || 
                  await isDepartmentHead(companyId, userId);
            
        default:
            return false;
    }
}

/**
 * Check if a user has any subordinates
 * @param {number} companyId - The company ID
 * @param {number} userId - The user ID
 * @returns {Promise<boolean>} - True if the user has subordinates
 */
async function hasSubordinates(companyId, userId) {
    try {
        const [rows] = await db.execute(
            'SELECT 1 FROM users WHERE reports_to = ? AND company_id = ? LIMIT 1',
            [userId, companyId]
        );
        return rows.length > 0;
    } catch (error) {
        console.error('Error checking if user has subordinates:', error);
        return false;
    }
}

/**
 * Check if a user is a department head
 * @param {number} companyId - The company ID
 * @param {number} userId - The user ID
 * @returns {Promise<boolean>} - True if the user is a department head
 */
async function isDepartmentHead(companyId, userId) {
    try {
        const [user] = await db.execute(
            'SELECT department, user_role FROM users WHERE user_id = ? AND company_id = ?',
            [userId, companyId]
        );
        
        if (user.length === 0 || !user[0].department) return false;
        
        // Check if this user is the highest-level person in their department
        const [higherUsers] = await db.execute(
            `SELECT 1 FROM users 
             WHERE company_id = ? AND department = ? AND hierarchy_level < 
                (SELECT hierarchy_level FROM users WHERE user_id = ? AND company_id = ?)
             LIMIT 1`,
            [companyId, user[0].department, userId, companyId]
        );
        
        return higherUsers.length === 0;
    } catch (error) {
        console.error('Error checking if user is department head:', error);
        return false;
    }
}

module.exports = {
    isSubordinate,
    getUserHierarchyLevel,
    hasPermission,
    hasSubordinates,
    isDepartmentHead
};