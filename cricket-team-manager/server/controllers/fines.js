const Fine = require('../models/Fine');
const Team = require('../models/Team');

// @desc    Get all fines (for a team or all if admin)
// @route   GET /api/fines
// @access  Private
exports.getFines = async (req, res, next) => {
    try {
        let query;

        if (req.user.role === 'admin') {
            query = Fine.find();
        } else {
            // If leader or player, get fines for their team
            // But first need to find which team they belong to or fines assigned to them
            // Simply, let's allow finding fines assigned to the user OR if leader, fines in their team

            // For now, let's just return fines assigned to the logged in user if player
            // If leader, return fines for the team they lead

            const team = await Team.findOne({ $or: [{ leader: req.user.id }, { members: req.user.id }] });

            if (req.user.role === 'leader' && team) {
                query = Fine.find({ team: team._id });
            } else {
                query = Fine.find({ user: req.user.id });
            }
        }

        const fines = await query.populate('user', 'username').populate('match', 'date opponent');

        res.status(200).json({ success: true, count: fines.length, data: fines });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Create a fine (Leader/Admin)
// @route   POST /api/fines
// @access  Private (Leader/Admin)
exports.createFine = async (req, res, next) => {
    try {
        // Assume team is passed or derived from leader
        // If leader, fine must be for a member of their team

        const team = await Team.findOne({ leader: req.user.id });

        if (req.user.role !== 'admin' && !team) {
            return res.status(400).json({ success: false, error: 'User is not a leader of any team' });
        }

        // If admin, they might pass teamId
        const teamId = req.body.team || (team ? team._id : null);

        if (!teamId) {
            return res.status(400).json({ success: false, error: 'Team ID required' });
        }

        req.body.team = teamId;

        const fine = await Fine.create(req.body);

        res.status(201).json({ success: true, data: fine });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};


// @desc    Mark fine as paid (Leader/Admin)
// @route   PUT /api/fines/:id/pay
// @access  Private (Leader/Admin)
exports.payFine = async (req, res, next) => {
    try {
        let fine = await Fine.findById(req.params.id);

        if (!fine) {
            return res.status(404).json({ success: false, error: 'Fine not found' });
        }

        // Authorization check
        // Admin or Leader of the team
        if (req.user.role !== 'admin') {
            const team = await Team.findById(fine.team);
            if (!team || team.leader.toString() !== req.user.id) {
                return res.status(401).json({ success: false, error: 'Not authorized to update this fine' });
            }
        }

        fine = await Fine.findByIdAndUpdate(req.params.id, { isPaid: true }, {
            new: true,
            runValidators: true
        });

        res.status(200).json({ success: true, data: fine });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
