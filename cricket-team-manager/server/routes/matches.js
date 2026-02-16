
const express = require('express');
const router = express.Router();

const {
    createMatch,
    getMatches,
    getMatch,
    deleteMatch,
    joinMatch,
    leaveMatch
} = require('../controllers/matches');

const { protect, authorize } = require('../middleware/auth');

router.route('/')
    .post(protect, authorize('leader', 'admin'), createMatch)
    .get(protect, getMatches);

router.route('/:id')
    .get(protect, getMatch)
    .delete(protect, authorize('leader', 'admin'), deleteMatch);

router.route('/:id/join')
    .put(protect, joinMatch);

router.route('/:id/leave')
    .put(protect, leaveMatch);

module.exports = router;
