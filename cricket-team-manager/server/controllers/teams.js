const Team = require('../models/Team');
const User = require('../models/User');

// @desc    Get all teams
// @route   GET /api/teams
// @access  Public
exports.getTeams = async (req, res, next) => {
    try {
        const teams = await Team.find().populate('leader', 'username');
        res.status(200).json({ success: true, count: teams.length, data: teams });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get single team
// @route   GET /api/teams/:id
// @access  Public
exports.getTeam = async (req, res, next) => {
    try {
        const team = await Team.findById(req.params.id)
            .populate('leader', 'username email')
            .populate('members', 'username email')
            .populate('joinRequests', 'username email');

        if (!team) {
            return res.status(404).json({ success: false, error: 'Team not found' });
        }

        res.status(200).json({ success: true, data: team });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Create new team
// @route   POST /api/teams
// @access  Private
exports.createTeam = async (req, res, next) => {
    try {
        // Add user to req.body
        req.body.leader = req.user.id;

        // Check for existing team
        const publishedTeam = await Team.findOne({ leader: req.user.id });

        // If the user is not an admin, they can only add one team
        if (publishedTeam && req.user.role !== 'admin') {
            return res.status(400).json({ success: false, error: `The user with ID ${req.user.id} has already created a team` });
        }

        const team = await Team.create(req.body);

        // Update user role to leader if not admin
        if (req.user.role !== 'admin') {
            await User.findByIdAndUpdate(req.user.id, { role: 'leader', team: team._id });
        }

        res.status(201).json({ success: true, data: team });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Join a team (request)
// @route   POST /api/teams/:id/join
exports.joinTeamRequest = async (req, res, next) => {
    try {
        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({ success: false, error: 'Team not found' });
        }

        // Check if already a member or requested
        if (team.members.includes(req.user.id) || team.joinRequests.includes(req.user.id)) {
            return res.status(400).json({ success: false, error: 'Already a member or request pending' });
        }

        team.joinRequests.push(req.user.id);
        await team.save();

        res.status(200).json({ success: true, data: team });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Approve join request
// @route   PUT /api/teams/:id/approve
// @access  Private (Leader/Admin)
exports.approveJoinRequest = async (req, res, next) => {
    try {
        const { userId } = req.body;
        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({ success: false, error: 'Team not found' });
        }

        // Make sure user is team leader or admin
        if (team.leader.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ success: false, error: 'Not authorized to update this team' });
        }

        if (!team.joinRequests.includes(userId)) {
            return res.status(400).json({ success: false, error: 'User has not requested to join' });
        }

        // Add to members and remove from requests
        team.members.push(userId);
        team.joinRequests = team.joinRequests.filter(id => id.toString() !== userId);

        await team.save();

        // Update user's team field
        await User.findByIdAndUpdate(userId, { team: team._id });

        res.status(200).json({ success: true, data: team });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
