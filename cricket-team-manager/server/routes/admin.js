const express = require('express');
const {
    getStats,
    getAllUsers,
    deleteUser
} = require('../controllers/admin');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.use(authorize('admin'));

router.get('/stats', getStats);
router.route('/users')
    .get(getAllUsers);

router.route('/users/:id')
    .delete(deleteUser);

module.exports = router;
