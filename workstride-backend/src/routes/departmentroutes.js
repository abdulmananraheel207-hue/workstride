// src/routes/departmentRoutes.js
const express = require('express');
const router = express.Router();
const {
    getDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment
} = require('../controllers/departmentController');
const verifyToken = require('../middleware/auth');

// All routes are protected and require authentication
router.get('/', verifyToken, getDepartments);
router.post('/', verifyToken, createDepartment);
router.put('/:id', verifyToken, updateDepartment);
router.delete('/:id', verifyToken, deleteDepartment);

module.exports = router;