const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/auth');
const ctrl = require('../controllers/dashboardController');

router.get('/department-members', verifyToken, ctrl.getDepartmentMembers);
router.get('/department-tasks', verifyToken, ctrl.getTasksByDepartment);
router.get('/my-department-members', verifyToken, ctrl.getMyDepartmentMembers);
router.get('/department-tasks-status', verifyToken, ctrl.getDepartmentTasksStatus);
router.get('/employee-tasks-status', verifyToken, ctrl.getEmployeeTasksStatus);

module.exports = router;