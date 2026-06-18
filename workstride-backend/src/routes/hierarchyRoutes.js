// src/routes/hierarchyRoutes.js
const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/auth');
const ctrl = require('../controllers/hierarchyController');

router.post('/create', verifyToken, ctrl.createHierarchy);
router.post('/add-member', verifyToken, ctrl.addMember);
router.get('/', verifyToken, ctrl.getHierarchy);
router.get('/tree', verifyToken, ctrl.getTree);
router.put('/update-member/:userId', verifyToken, ctrl.updateMember);
router.delete('/delete-member/:userId', verifyToken, ctrl.deleteMember);
router.get('/roles', verifyToken, ctrl.getRoles);
router.get('/status', verifyToken, ctrl.checkHierarchyStatus);

module.exports = router;
