import express from 'express';
import { getUserNotes, saveUserNote, deleteUserNote } from '../controllers/notesController.js';
import verifyToken from '../middleware/auth.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(verifyToken);

// GET /api/notes - Get user's notes
router.get('/', getUserNotes);

// PUT /api/notes - Save/update user's notes
router.put('/', saveUserNote);

// DELETE /api/notes - Delete user's notes
router.delete('/', deleteUserNote);

export default router;