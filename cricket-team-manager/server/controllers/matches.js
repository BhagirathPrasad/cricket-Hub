const Match = require("../models/Match");
const Team = require("../models/Team");
const mongoose = require("mongoose");

/* =====================================================
   COMMON HELPERS (PRO PATTERN)
===================================================== */

// Async wrapper (removes repeated try/catch)
const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Standard API response
const sendResponse = (res, status, success, message, data = null) => {
    res.status(status).json({ success, message, data });
};

/* =====================================================
   Helper: Get Leader Team
===================================================== */
const getLeaderTeam = async (leaderId) => {
    return await Team.findOne({ leader: leaderId });
};

/* =====================================================
   Helper: Authorization Check
===================================================== */
const canManageMatch = async (user, match) => {
    if (user.role === "admin") return true;

    const team = await Team.findById(match.team);
    return team && team.leader.toString() === user.id;
};

/* =====================================================
   Create Match
   POST /api/matches
===================================================== */
exports.createMatch = asyncHandler(async (req, res) => {

    let teamId = req.body.team;

    // Leader forced to own team
    if (req.user.role === "leader") {
        const team = await getLeaderTeam(req.user.id);

        if (!team)
            return sendResponse(res, 403, false,
                "You are not leading any team");

        teamId = team._id;
    }

    if (!mongoose.Types.ObjectId.isValid(teamId))
        return sendResponse(res, 400, false, "Invalid team ID");

    const team = await Team.findById(teamId);
    if (!team)
        return sendResponse(res, 404, false, "Team not found");

    const match = await Match.create({
        ...req.body,
        team: teamId,
    });

    sendResponse(res, 201, true, "Match created", match);
});

/* =====================================================
   Get All Matches
   GET /api/matches
===================================================== */
exports.getMatches = asyncHandler(async (req, res) => {

    const matches = await Match.find()
        .populate("team", "name leader")
        .sort({ date: 1 })
        .lean(); // performance boost

    sendResponse(res, 200, true, "Matches fetched", {
        count: matches.length,
        matches,
    });
});

/* =====================================================
   Get Single Match
   GET /api/matches/:id
===================================================== */
exports.getMatch = asyncHandler(async (req, res) => {

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id))
        return sendResponse(res, 400, false, "Invalid match ID");

    const match = await Match.findById(id)
        .populate("team", "name leader members");

    if (!match)
        return sendResponse(res, 404, false, "Match not found");

    sendResponse(res, 200, true, "Match fetched", match);
});

/* =====================================================
   Delete Match
   DELETE /api/matches/:id
===================================================== */
exports.deleteMatch = asyncHandler(async (req, res) => {

    const match = await Match.findById(req.params.id);

    if (!match)
        return sendResponse(res, 404, false, "Match not found");

    const allowed = await canManageMatch(req.user, match);

    if (!allowed)
        return sendResponse(res, 403, false,
            "Not authorized to delete this match");

    await match.deleteOne();

    sendResponse(res, 200, true, "Match deleted");
});

