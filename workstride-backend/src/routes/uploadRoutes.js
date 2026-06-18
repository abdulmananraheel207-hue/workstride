import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import verifyToken from '../middleware/auth.js';

const router = express.Router();

// Create separate upload directories
const chatUploadDir = 'uploads/chat_files';
const taskUploadDir = 'uploads/task_files';

// Ensure upload directories exist
[chatUploadDir, taskUploadDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`✅ Created upload directory: ${dir}`);
    }
});

// Separate storage configurations
const chatStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, chatUploadDir);
    },
    filename: (req, file, cb) => {
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9.\-]/g, '_');
        const uniqueName = `${Date.now()}-${cleanName}`;
        cb(null, uniqueName);
    }
});

const taskStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, taskUploadDir);
    },
    filename: (req, file, cb) => {
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9.\-]/g, '_');
        const uniqueName = `${Date.now()}-${cleanName}`;
        cb(null, uniqueName);
    }
});

// Create separate upload instances
const chatUpload = multer({
    storage: chatStorage,
    limits: { fileSize: 10 * 1024 * 1024 }
});

const taskUpload = multer({
    storage: taskStorage,
    limits: { fileSize: 10 * 1024 * 1024 }
});

// Chat file upload - uses chatUpload
router.post('/chat-file', verifyToken, chatUpload.single('file'), (req, res) => {
    try {
        console.log('📤 Chat file upload request received:', req.file);

        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No file uploaded'
            });
        }

        const fileUrl = `/uploads/chat_files/${req.file.filename}`;

        console.log('✅ Chat file uploaded successfully:', fileUrl);

        res.json({
            success: true,
            fileUrl: fileUrl,
            fileName: req.file.originalname,
            fileSize: req.file.size,
            fileType: req.file.mimetype
        });

    } catch (error) {
        console.error('❌ Chat upload error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to upload chat file'
        });
    }
});

// Task file upload - uses taskUpload 
router.post('/task-file', verifyToken, taskUpload.single('file'), (req, res) => {
    try {
        console.log('📤 Task file upload request received:', req.file);

        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No file uploaded'
            });
        }

        const fileUrl = `/uploads/task_files/${req.file.filename}`;

        console.log('✅ Task file uploaded successfully:', fileUrl);

        res.json({
            success: true,
            fileUrl: fileUrl,
            fileName: req.file.originalname,
            fileSize: req.file.size,
            fileType: req.file.mimetype
        });

    } catch (error) {
        console.error('❌ Task upload error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to upload task file'
        });
    }
});

export default router;