// src/routes/roleRoutes.js
const express = require('express');
const router = express.Router();
const {
    getRoles,
    createRole,
    updateRole,
    deleteRole
} = require('../controllers/roleController');
const verifyToken = require('../middleware/auth');

// All routes are protected and require authentication
router.get('/', verifyToken, getRoles);
router.post('/', verifyToken, createRole);
router.put('/:id', verifyToken, updateRole);
router.delete('/:id', verifyToken, deleteRole);

module.exports = router;