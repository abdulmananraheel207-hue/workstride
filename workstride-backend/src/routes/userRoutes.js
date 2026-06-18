import express from 'express';
import verifyToken from '../middleware/auth.js';
import { listCompanyUsers, createUser, getSubordinates } from '../controllers/userController.js';
import db from '../../db.js';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for file uploads - Save in profile_files folder
const profileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/profile_files');  // This will create: workstride-backend/uploads/profile_files/
    },
    filename: (req, file, cb) => {
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9.\-]/g, '_');
        const uniqueName = `${Date.now()}-${cleanName}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: profileStorage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.fieldname === 'profileImage') {
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
            if (allowedTypes.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(new Error('Only image files are allowed for profile pictures'), false);
            }
        } else if (file.fieldname === 'cv') {
            const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
            if (allowedTypes.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(new Error('Only PDF and Word documents are allowed for CV'), false);
            }
        }
    }
});

// Existing routes
router.get('/', verifyToken, listCompanyUsers);           // /api/users/
router.post('/', verifyToken, createUser);                // /api/users/
router.get('/subordinates', verifyToken, getSubordinates); // /api/users/subordinates

// Get user profile
router.get('/profile', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const [users] = await db.execute(
            'SELECT user_id, name, user_email, user_role as role, department, profile_picture, cv_path, cv_original_name FROM users WHERE user_id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[0];
        res.json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error('Error getting user profile:', error);
        res.status(500).json({
            success: false,
            message: 'Error getting user profile',
            error: error.message
        });
    }
});

// Upload profile picture
router.post('/upload-profile-picture', verifyToken, upload.single('profileImage'), async (req, res) => {
    try {
        const userId = req.user.id;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const profilePicturePath = `/uploads/profile_files/${req.file.filename}`;

        // Update user profile picture in database
        await db.execute(
            'UPDATE users SET profile_picture = ? WHERE user_id = ?',
            [profilePicturePath, userId]
        );

        res.json({
            success: true,
            message: 'Profile picture uploaded successfully',
            data: {
                profilePicture: profilePicturePath
            }
        });

    } catch (error) {
        console.error('Error uploading profile picture:', error);
        res.status(500).json({
            success: false,
            message: 'Error uploading profile picture',
            error: error.message
        });
    }
});

// Upload CV
router.post('/upload-cv', verifyToken, upload.single('cv'), async (req, res) => {
    try {
        const userId = req.user.id;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const cvPath = `/uploads/profile_files/${req.file.filename}`;
        const originalFileName = req.file.originalname;

        // Update user CV in database
        await db.execute(
            'UPDATE users SET cv_path = ?, cv_original_name = ? WHERE user_id = ?',
            [cvPath, originalFileName, userId]
        );

        res.json({
            success: true,
            message: 'CV uploaded successfully',
            data: {
                cvPath: cvPath,
                originalName: originalFileName
            }
        });

    } catch (error) {
        console.error('Error uploading CV:', error);
        res.status(500).json({
            success: false,
            message: 'Error uploading CV',
            error: error.message
        });
    }
});

// Change password
router.put('/change-password', verifyToken, async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        const userId = req.user.id;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'All password fields are required'
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password and confirm password do not match'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 6 characters long'
            });
        }

        // Get user from database
        const [users] = await db.execute(
            'SELECT user_id, user_password FROM users WHERE user_id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[0];

        // Verify current password
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.user_password);
        if (!isCurrentPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Hash new password
        const saltRounds = 10;
        const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update password in database
        await db.execute(
            'UPDATE users SET user_password = ? WHERE user_id = ?',
            [hashedNewPassword, userId]
        );

        res.json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({
            success: false,
            message: 'Error changing password',
            error: error.message
        });
    }
});

// Get CV (for viewing)
router.get('/cv/:userId', verifyToken, async (req, res) => {
    try {
        const targetUserId = req.params.userId;
        const currentUserId = req.user.id;
        const userRole = (req.user.role || '').toLowerCase();
        const isCEO = userRole === 'ceo';

        // Users can only view their own CV or CEO can view anyone's CV
        if (parseInt(targetUserId) !== parseInt(currentUserId) && !isCEO) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only view your own CV.'
            });
        }

        const [users] = await db.execute(
            'SELECT cv_path, cv_original_name FROM users WHERE user_id = ?',
            [targetUserId]
        );

        if (users.length === 0 || !users[0].cv_path) {
            return res.status(404).json({
                success: false,
                message: 'CV not found'
            });
        }

        const user = users[0];
        res.json({
            success: true,
            data: {
                cvPath: user.cv_path,
                originalName: user.cv_original_name
            }
        });

    } catch (error) {
        console.error('Error getting CV:', error);
        res.status(500).json({
            success: false,
            message: 'Error getting CV',
            error: error.message
        });
    }
});

// Update user profile (basic info)
router.put('/profile', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { name, department } = req.body;

        await db.execute(
            'UPDATE users SET name = ?, department = ? WHERE user_id = ?',
            [name, department, userId]
        );

        res.json({
            success: true,
            message: 'Profile updated successfully'
        });

    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating profile',
            error: error.message
        });
    }
});


router.delete('/company', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const companyId = req.user.companyId;
        const userRole = (req.user.role || '').toLowerCase();

        // Check if user is CEO
        if (userRole !== 'ceo') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only CEO can delete the company.'
            });
        }

        // Start a transaction
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            console.log(`🗑️ Deleting company ${companyId} and all related data...`);


            // Delete all users from the company
            const [deleteUsersResult] = await connection.execute(
                'DELETE FROM users WHERE company_id = ?',
                [companyId]
            );
            console.log(`✅ Deleted ${deleteUsersResult.affectedRows} users`);

            // Delete the company
            const [deleteCompanyResult] = await connection.execute(
                'DELETE FROM companies WHERE company_id = ?',
                [companyId]
            );

            if (deleteCompanyResult.affectedRows === 0) {
                throw new Error('Company not found');
            }

            console.log(`✅ Deleted company ${companyId}`);

            // Commit the transaction
            await connection.commit();

            console.log(`🎉 Company ${companyId} and all its data deleted successfully`);

            res.json({
                success: true,
                message: 'Company and all users deleted successfully',
                data: {
                    usersDeleted: deleteUsersResult.affectedRows
                }
            });

        } catch (error) {
            // Rollback if any error occurs
            await connection.rollback();
            console.error('❌ Transaction rolled back due to error:', error);
            throw error;
        } finally {
            connection.release();
        }

    } catch (error) {
        console.error('Error deleting company:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting company',
            error: error.message
        });
    }
});

export default router;