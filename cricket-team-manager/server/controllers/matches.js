const Match = require('../models/Match');
const Team = require('../models/Team');

// @desc    Get all matches
// @route   GET /api/matches
// @access  Public
exports.getMatches = async (req, res, next) => {
    try {
        const matches = await Match.find().populate('team', 'name');
        res.status(200).json({ success: true, count: matches.length, data: matches });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get single match
// @route   GET /api/matches/:id
// @access  Public
exports.getMatch = async (req, res, next) => {
    try {
        const match = await Match.findById(req.params.id).populate('team', 'name');

        if (!match) {
            return res.status(404).json({ success: false, error: 'Match not found' });
        }

        res.status(200).json({ success: true, data: match });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Create new match
// @route   POST /api/matches
// @access  Private (Leader/Admin)
exports.createMatch = async (req, res, next) => {
    try {
        // Find team managed by user
        const team = await Team.findOne({ leader: req.user.id });

        if (!team && req.user.role !== 'admin') {
            return res.status(400).json({ success: false, error: 'User is not a leader of any team' });
        }

        if (req.user.role !== 'admin') {
            req.body.team = team._id;
        }

        const match = await Match.create(req.body);

        res.status(201).json({ success: true, data: match });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
