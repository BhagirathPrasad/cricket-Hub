const User = require('../models/User');
const Team = require('../models/Team');
const Match = require('../models/Match');
const Fine = require('../models/Fine');

// @desc    Get system stats
// @route   GET /api/admin/stats
// @access  Private (Admin)
exports.getStats = async (req, res, next) => {
    try {
        const userCount = await User.countDocuments();
        const teamCount = await Team.countDocuments();
        const matchCount = await Match.countDocuments();
        const fineCount = await Fine.countDocuments();

        // Calculate total fines collected
        const paidFines = await Fine.find({ isPaid: true });
        const totalCollected = paidFines.reduce((acc, fine) => acc + fine.amount, 0);

        res.status(200).json({
            success: true,
            data: {
                users: userCount,
                teams: teamCount,
                matches: matchCount,
                fines_count: fineCount,
                total_collected: totalCollected
            }
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
exports.getAllUsers = async (req, res, next) => {
    try {
        const users = await User.find();
        res.status(200).json({ success: true, count: users.length, data: users });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin)
exports.deleteUser = async (req, res, next) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, data: {} });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
