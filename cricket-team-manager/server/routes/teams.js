const express = require('express');
const {
    getTeams,
    getTeam,
    createTeam,
    joinTeamRequest,
    approveJoinRequest
} = require('../controllers/teams');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router
    .route('/')
    .get(protect, getTeams)
    .post(protect, createTeam);

router
    .route('/:id')
    .get(getTeam);

router.post('/:id/join', protect, joinTeamRequest);
router.put('/:id/approve', protect, authorize('leader', 'admin'), approveJoinRequest);

module.exports = router;
