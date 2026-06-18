const db = require('../../db.js');
const bcrypt = require('bcrypt');

/**
 * Controller for CEO permission delegation
 */

// Delegate CEO permissions to another user
exports.delegatePermissions = async (req, res) => {
    try {
        const { userId, password } = req.body;
        const delegatorId = req.user.id;
        const companyId = req.user.companyId;
        const delegatorRole = req.user.role;

        // Verify the user is CEO
        const isCEO = (delegatorRole || '').toLowerCase() === 'ceo' || req.user.is_ceo;
        if (!isCEO) {
            return res.status(403).json({
                success: false,
                message: 'Only the CEO can delegate permissions'
            });
        }

        // Verify CEO's password for security
        const [delegator] = await db.query(
            'SELECT user_password FROM users WHERE id = ? AND company_id = ?',
            [delegatorId, companyId]
        );

        if (!delegator || !delegator.user_password) {
            return res.status(404).json({
                success: false,
                message: 'CEO account not found'
            });
        }

        const passwordMatch = await bcrypt.compare(password, delegator.user_password);
        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password. Permission delegation requires CEO authentication.'
            });
        }

        // Check if target user exists
        const [targetUser] = await db.query(
            'SELECT id, user_role FROM users WHERE id = ? AND company_id = ?',
            [userId, companyId]
        );

        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: 'Target user not found'
            });
        }

        // Update user with delegated permissions
        await db.query(
            'UPDATE users SET has_ceo_permissions = 1 WHERE id = ? AND company_id = ?',
            [userId, companyId]
        );

        // Log the delegation for audit purposes
        await db.query(
            'INSERT INTO permission_delegations (delegator_id, delegatee_id, company_id, delegated_at) VALUES (?, ?, ?, NOW())',
            [delegatorId, userId, companyId]
        );

        return res.status(200).json({
            success: true,
            message: 'CEO permissions successfully delegated'
        });
    } catch (error) {
        console.error('Error delegating permissions:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred while delegating permissions'
        });
    }
};

// Revoke delegated CEO permissions
exports.revokeDelegation = async (req, res) => {
    try {
        const { userId, password } = req.body;
        const delegatorId = req.user.id;
        const companyId = req.user.companyId;
        const delegatorRole = req.user.role;

        // Verify the user is CEO
        const isCEO = (delegatorRole || '').toLowerCase() === 'ceo' || req.user.is_ceo;
        if (!isCEO) {
            return res.status(403).json({
                success: false,
                message: 'Only the CEO can revoke delegated permissions'
            });
        }

        // Verify CEO's password for security
        const [delegator] = await db.query(
            'SELECT user_password FROM users WHERE id = ? AND company_id = ?',
            [delegatorId, companyId]
        );

        if (!delegator || !delegator.user_password) {
            return res.status(404).json({
                success: false,
                message: 'CEO account not found'
            });
        }

        const passwordMatch = await bcrypt.compare(password, delegator.user_password);
        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password. Permission revocation requires CEO authentication.'
            });
        }

        // Update user to revoke delegated permissions
        await db.query(
            'UPDATE users SET has_ceo_permissions = 0 WHERE id = ? AND company_id = ?',
            [userId, companyId]
        );

        // Log the revocation for audit purposes
        await db.query(
            'UPDATE permission_delegations SET revoked_at = NOW() WHERE delegatee_id = ? AND company_id = ? AND revoked_at IS NULL',
            [userId, companyId]
        );

        return res.status(200).json({
            success: true,
            message: 'CEO permissions successfully revoked'
        });
    } catch (error) {
        console.error('Error revoking delegated permissions:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred while revoking delegated permissions'
        });
    }
};

// List users with delegated CEO permissions
exports.listDelegations = async (req, res) => {
    try {
        const delegatorId = req.user.id;
        const companyId = req.user.companyId;
        const delegatorRole = req.user.role;

        // Verify the user is CEO
        const isCEO = (delegatorRole || '').toLowerCase() === 'ceo' || req.user.is_ceo;
        if (!isCEO) {
            return res.status(403).json({
                success: false,
                message: 'Only the CEO can view permission delegations'
            });
        }

        // Get users with delegated permissions
        const delegatedUsers = await db.query(
            `SELECT u.id, u.name, u.user_role, u.department, 
             pd.delegated_at, pd.revoked_at
             FROM users u
             LEFT JOIN permission_delegations pd ON u.id = pd.delegatee_id
             WHERE u.company_id = ? AND u.has_ceo_permissions = 1`,
            [companyId]
        );

        return res.status(200).json({
            success: true,
            data: delegatedUsers
        });
    } catch (error) {
        console.error('Error listing delegated permissions:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred while listing delegated permissions'
        });
    }
};