const express = require('express');
const verifyToken = require('../middleware/auth');
const chatController = require('../controllers/chatController');

const router = express.Router();

router.get('/messages', verifyToken, chatController.getMessages);
router.post('/messages', verifyToken, chatController.sendMessage);
router.get('/departments', verifyToken, chatController.getUserDepartments);
router.get('/unread-count', verifyToken, chatController.getUnreadCount);
router.post('/mark-read', verifyToken, chatController.markAsRead);
router.get('/users', verifyToken, chatController.getUsers);
router.get('/private-messages', verifyToken, chatController.getPrivateMessages);
router.post('/private-messages', verifyToken, chatController.sendPrivateMessage);

console.log('✅ All chat routes defined successfully');

module.exports = router;