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

        res.status(201).json({
            success: true,
            data: match
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};


// ==============================
// Get All Matches (WITH TEAM)
// ==============================
exports.getMatches = async (req, res) => {
    try {

        const matches = await Match.find()
            .populate('team', 'name leader');

        res.status(200).json({
            success: true,
            count: matches.length,
            data: matches
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};


// ==============================
// Get Single Match
// ==============================
exports.getMatch = async (req, res) => {
    try {

        const match = await Match.findById(req.params.id)
            .populate('team', 'name leader players');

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
            error: error.message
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
            error: error.message
        });
    }
};
