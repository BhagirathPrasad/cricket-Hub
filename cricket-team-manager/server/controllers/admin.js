const mongoose = require("mongoose");
const User = require("../models/User");
const Team = require("../models/Team");
const Match = require("../models/Match");
const Fine = require("../models/Fine");

/* =====================================================
   COMMON HELPERS (NEW ✅)
===================================================== */

// async wrapper (avoids try/catch repetition)
const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Standard API response
const sendResponse = (res, status, success, message, data = null) => {
    res.status(status).json({
        success,
        message,
        data,
    });
};

// Validate Mongo ObjectId
const isValidObjectId = (id) =>
    mongoose.Types.ObjectId.isValid(id);

/* =====================================================
   @desc    Get system stats
   @route   GET /api/admin/stats
===================================================== */
exports.getStats = asyncHandler(async (req, res) => {

    const [
        userCount,
        teamCount,
        matchCount,
        fineCount,
        fineAggregation,
    ] = await Promise.all([
        User.countDocuments(),
        Team.countDocuments(),
        Match.countDocuments(),
        Fine.countDocuments(),
        Fine.aggregate([
            { $match: { isPaid: true } },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$amount" },
                },
            },
        ]),
    ]);

    const totalCollected =
        fineAggregation[0]?.total || 0;

    sendResponse(res, 200, true, "Stats fetched successfully", {
        users: userCount,
        teams: teamCount,
        matches: matchCount,
        fines_count: fineCount,
        total_collected: totalCollected,
    });
});

/* =====================================================
   @desc    Get all users
   @route   GET /api/admin/users
===================================================== */
exports.getAllUsers = asyncHandler(async (req, res) => {

    const users = await User.find()
        .select("-password -__v")
        .sort({ createdAt: -1 })
        .lean(); // ⚡ performance boost (no mongoose docs)

    sendResponse(res, 200, true, "Users fetched successfully", {
        count: users.length,
        users,
    });
});

/* =====================================================
   @desc    Delete user
   @route   DELETE /api/admin/users/:id
===================================================== */
exports.deleteUser = asyncHandler(async (req, res) => {

    const { id } = req.params;

    // Validate ID
    if (!isValidObjectId(id)) {
        return sendResponse(res, 400, false, "Invalid user ID");
    }

    const user = await User.findById(id);

    if (!user) {
        return sendResponse(res, 404, false, "User not found");
    }

    // Prevent deleting admin
    if (user.role === "admin") {
        return sendResponse(
            res,
            403,
            false,
            "Admin account cannot be deleted"
        );
    }

    // NEW ✅ Safety Check:
    // remove user from team if exists
    if (user.team) {
        await Team.updateOne(
            { _id: user.team },
            { $pull: { members: user._id } }
        );
    }

    await user.deleteOne();

    sendResponse(res, 200, true, "User deleted successfully");
});

/* =====================================================
   NEW FUNCTION ✅
   @desc    Change User Role (Admin Tool)
   @route   PATCH /api/admin/users/:id/role
===================================================== */
exports.updateUserRole = asyncHandler(async (req, res) => {

    const { id } = req.params;
    const { role } = req.body;

    const allowedRoles = ["player", "leader", "admin"];

    if (!allowedRoles.includes(role)) {
        return sendResponse(res, 400, false, "Invalid role");
    }

    if (!isValidObjectId(id)) {
        return sendResponse(res, 400, false, "Invalid user ID");
    }

    const user = await User.findByIdAndUpdate(
        id,
        { role },
        { new: true }
    ).select("-password -__v");

    if (!user) {
        return sendResponse(res, 404, false, "User not found");
    }

    sendResponse(res, 200, true, "User role updated", user);
});

/* =====================================================
   NEW FUNCTION ✅
   @desc    Get Dashboard Recent Activity
   @route   GET /api/admin/recent
===================================================== */
exports.getRecentActivity = asyncHandler(async (req, res) => {

    const recentUsers = await User.find()
        .select("username email createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();

    const recentMatches = await Match.find()
        .select("opponent date")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();

    sendResponse(res, 200, true, "Recent activity fetched", {
        recentUsers,
        recentMatches,
    });
});

/* =====================================================
   NEW FUNCTION ✅
   @desc    Toggle User Active Status
   @route   PATCH /api/admin/users/:id/toggle-status
===================================================== */
exports.toggleUserStatus = asyncHandler(async (req, res) => {

    const { id } = req.params;

    if (!isValidObjectId(id)) {
        return sendResponse(res, 400, false, "Invalid user ID");
    }

    const user = await User.findById(id);

    if (!user) {
        return sendResponse(res, 404, false, "User not found");
    }

    // Prevent toggling admin status
    if (user.role === "admin") {
        return sendResponse(res, 403, false, "Cannot disable admin account");
    }

    user.isActive = !user.isActive;
    await user.save();

    sendResponse(res, 200, true, "User status updated", {
        isActive: user.isActive
    });
});

/* =====================================================
   NEW FUNCTION ✅
   @desc    Get User by ID
   @route   GET /api/admin/users/:id
===================================================== */
exports.getUserById = asyncHandler(async (req, res) => {

    const { id } = req.params;

    if (!isValidObjectId(id)) {
        return sendResponse(res, 400, false, "Invalid user ID");
    }

    const user = await User.findById(id).select("-password -__v");

    if (!user) {
        return sendResponse(res, 404, false, "User not found");
    }

    sendResponse(res, 200, true, "User details fetched", user);
});
