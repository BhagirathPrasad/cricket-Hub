const express = require('express');
const {
    getMatches,
    getMatch,
    createMatch
} = require('../controllers/matches');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router
    .route('/')
    .get(getMatches)
    .post(protect, authorize('leader', 'admin'), createMatch);

router
    .route('/:id')
    .get(getMatch);

module.exports = router;
