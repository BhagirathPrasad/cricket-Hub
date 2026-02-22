const Fine = require("../models/Fine");
const Team = require("../models/Team");
const mongoose = require("mongoose");

/* =====================================================
   COMMON HELPERS (PRO PATTERN)
===================================================== */

// Async wrapper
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
const canManageFine = async (user, fine) => {
    if (user.role === "admin") return true;

    const team = await Team.findById(fine.team);
    return team && team.leader.toString() === user.id;
};

/* =====================================================
   @desc    Get fines
   @route   GET /api/fines
===================================================== */
exports.getFines = asyncHandler(async (req, res) => {

    let filter = {};

    if (req.user.role === "leader") {
        const team = await getLeaderTeam(req.user.id);

        if (!team)
            return sendResponse(res, 404, false,
                "Leader does not manage any team");

        filter.team = team._id;
    }

    if (req.user.role === "player") {
        filter.user = req.user.id;
    }

    const fines = await Fine.find(filter)
        .populate("user", "username email")
        .populate("match", "date opponent")
        .sort({ createdAt: -1 });
    // Note: No .lean() here — needed for virtual isPaid field

    sendResponse(res, 200, true, "Fines fetched", {
        count: fines.length,
        fines,
    });
});

/* =====================================================
   @desc    Create fine
   @route   POST /api/fines
===================================================== */
exports.createFine = asyncHandler(async (req, res) => {

    let teamId = req.body.team;

    // Leader auto-team assignment
    if (req.user.role === "leader") {

        const team = await getLeaderTeam(req.user.id);

        if (!team)
            return sendResponse(res, 403, false,
                "You are not leading any team");

        teamId = team._id;

        const isMember = team.members.some(
            m => m.toString() === req.body.user
        );

        if (!isMember)
            return sendResponse(res, 403, false,
                "Player does not belong to your team");
    }

    if (!teamId)
        return sendResponse(res, 400, false,
            "Team ID is required");

    const fine = await Fine.create({
        ...req.body,
        team: teamId,
    });

    await fine.populate("user", "username email");

    sendResponse(res, 201, true, "Fine created", fine);
});

/* =====================================================
   @desc    Mark fine as paid
   @route   PUT /api/fines/:id/pay
===================================================== */
exports.payFine = asyncHandler(async (req, res) => {

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id))
        return sendResponse(res, 400, false, "Invalid fine ID");

    const fine = await Fine.findById(id);

    if (!fine)
        return sendResponse(res, 404, false, "Fine not found");

    const allowed = await canManageFine(req.user, fine);

    if (!allowed)
        return sendResponse(res, 403, false,
            "Not authorized to update this fine");

    fine.status = "paid";
    fine.paymentDetails = {
        paidAt: new Date(),
        paidBy: req.user.id,
    };

    await fine.save();

    sendResponse(res, 200, true, "Fine marked as paid", fine);
});

/* =====================================================
   NEW FUNCTION ✅
   @desc    Update fine
   @route   PUT /api/fines/:id
===================================================== */
exports.updateFine = asyncHandler(async (req, res) => {

    const fine = await Fine.findById(req.params.id);

    if (!fine)
        return sendResponse(res, 404, false, "Fine not found");

    const allowed = await canManageFine(req.user, fine);

    if (!allowed)
        return sendResponse(res, 403, false,
            "Not authorized");

    Object.assign(fine, req.body);
    await fine.save();

    sendResponse(res, 200, true, "Fine updated", fine);
});

/* =====================================================
   NEW FUNCTION ✅
   @desc    Delete fine
   @route   DELETE /api/fines/:id
===================================================== */
exports.deleteFine = asyncHandler(async (req, res) => {

    const fine = await Fine.findById(req.params.id);

    if (!fine)
        return sendResponse(res, 404, false, "Fine not found");

    const allowed = await canManageFine(req.user, fine);

    if (!allowed)
        return sendResponse(res, 403, false,
            "Not authorized");

    await fine.deleteOne();

    sendResponse(res, 200, true, "Fine deleted");
});

/* =====================================================
   NEW FUNCTION ⭐ (REAL APP FEATURE)
   @desc    Team fine summary / analytics
   @route   GET /api/fines/summary
===================================================== */
exports.getFineSummary = asyncHandler(async (req, res) => {

    const summary = await Fine.aggregate([
        {
            $group: {
                _id: "$team",
                totalFines: { $sum: "$amount" },
                paidAmount: {
                    $sum: {
                        $cond: ["$isPaid", "$amount", 0]
                    }
                },
                unpaidAmount: {
                    $sum: {
                        $cond: ["$isPaid", 0, "$amount"]
                    }
                },
            },
        },
    ]);

    sendResponse(res, 200, true,
        "Fine summary generated", summary);
});
