const express = require('express');
const router = express.Router();
const delegationController = require('../controllers/delegationController');
const auth = require('../middleware/auth');

// Routes for CEO permission delegation
router.post('/delegate', auth, delegationController.delegatePermissions);
router.post('/revoke', auth, delegationController.revokeDelegation);
router.get('/list', auth, delegationController.listDelegations);

module.exports = router;