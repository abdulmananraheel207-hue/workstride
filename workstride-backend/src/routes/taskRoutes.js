import express from 'express';
import verifyToken from '../middleware/auth.js';
import {
    listTasks,
    getTasksForUserId,
    createTask,
    updateTask,
    deleteTask,
    reassignTask
} from '../controllers/taskController.js';

const router = express.Router();

router.get('/', verifyToken, listTasks);
router.get('/user/:userId', verifyToken, getTasksForUserId);
router.post('/', verifyToken, createTask);
router.put('/:id', verifyToken, updateTask);
router.delete('/:id', verifyToken, deleteTask);


router.put('/:id/reassign', verifyToken, reassignTask);


export default router;