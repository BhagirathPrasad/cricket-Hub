const express = require('express');
const {
    getTeams,
    createTeam,
    joinTeamRequest,
    approveJoinRequest
} = require('../controllers/teams');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router
    .route('/')
    .get(getTeams)
    .post(protect, createTeam);

router.post('/:id/join', protect, joinTeamRequest);
router.put('/:id/approve', protect, authorize('leader', 'admin'), approveJoinRequest);

module.exports = router;
