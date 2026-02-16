const Match = require('../models/Match');
const Team = require('../models/Team');


// ==============================
// Create Match
// ==============================
exports.createMatch = async (req, res) => {
    try {

        // check team exists
        const team = await Team.findById(req.body.team);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        const match = await Match.create(req.body);

        // Populate before returning
        const populatedMatch = await Match.findById(match._id)
            .populate('team', 'name leader')
            .populate('joinedMembers', '_id username');

        res.status(201).json({
            success: true,
            data: populatedMatch
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==============================
// Get All Matches (WITH TEAM)
// ==============================
exports.getMatches = async (req, res) => {
    try {

        const matches = await Match.find()
            .populate('team', 'name leader')
            .populate('joinedMembers', '_id username');

        res.status(200).json({
            success: true,
            count: matches.length,
            data: matches
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==============================
// Get Single Match
// ==============================
exports.getMatch = async (req, res) => {
    try {

        const match = await Match.findById(req.params.id)
            .populate('team', 'name leader')
            .populate('joinedMembers', '_id username');

        if (!match) {
            return res.status(404).json({
                success: false,
                message: 'Match not found'
            });
        }

        res.status(200).json({
            success: true,
            data: match
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==============================
// Delete Match
// ==============================
exports.deleteMatch = async (req, res) => {
    try {

        const match = await Match.findByIdAndDelete(req.params.id);

        if (!match) {
            return res.status(404).json({
                success: false,
                message: 'Match not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Match deleted'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==============================
// Join Match
// ==============================
exports.joinMatch = async (req, res) => {
    try {
        const matchId = req.params.id;
        const userId = req.user.id;

        // Find match
        const match = await Match.findById(matchId).populate('team');

        if (!match) {
            return res.status(404).json({
                success: false,
                message: 'Match not found'
            });
        }

        // Check if user already joined
        if (match.joinedMembers.includes(userId)) {
            return res.status(400).json({
                success: false,
                message: 'You have already joined this match'
            });
        }

        // Check if match is full
        if (match.joinedMembers.length >= match.requiredMembers) {
            return res.status(400).json({
                success: false,
                message: 'This match is full'
            });
        }

        // Add user to joined members
        match.joinedMembers.push(userId);
        await match.save();

        // Populate and return
        const updatedMatch = await Match.findById(matchId)
            .populate('team', 'name leader')
            .populate('joinedMembers', 'username');

        res.status(200).json({
            success: true,
            message: 'Successfully joined match',
            data: updatedMatch
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==============================
// Leave Match
// ==============================
exports.leaveMatch = async (req, res) => {
    try {
        const matchId = req.params.id;
        const userId = req.user.id;

        // Find match
        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({
                success: false,
                message: 'Match not found'
            });
        }

        // Check if user is in the match
        if (!match.joinedMembers.includes(userId)) {
            return res.status(400).json({
                success: false,
                message: 'You are not part of this match'
            });
        }

        // Remove user from joined members
        match.joinedMembers = match.joinedMembers.filter(
            (memberId) => memberId.toString() !== userId
        );
        await match.save();

        res.status(200).json({
            success: true,
            message: 'Successfully left match',
            data: match
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
