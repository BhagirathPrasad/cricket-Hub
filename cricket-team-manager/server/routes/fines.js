const express = require('express');
const {
    getFines,
    createFine,
    payFine
} = require('../controllers/fines');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router
    .route('/')
    .get(getFines)
    .post(authorize('leader', 'admin'), createFine);

router
    .route('/:id/pay')
    .put(authorize('leader', 'admin'), payFine);

module.exports = router;
