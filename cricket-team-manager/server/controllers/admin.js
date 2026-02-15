const User = require("../models/User");
const Team = require("../models/Team");
const Match = require("../models/Match");
const Fine = require("../models/Fine");
const mongoose = require("mongoose");

/* =====================================================
   @desc    Get system stats
   @route   GET /api/admin/stats
   @access  Private (Admin)
===================================================== */
exports.getStats = async (req, res) => {
    try {
        // Run DB queries in parallel (FASTER 🚀)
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
            fineAggregation.length > 0 ? fineAggregation[0].total : 0;

        return res.status(200).json({
            success: true,
            data: {
                users: userCount,
                teams: teamCount,
                matches: matchCount,
                fines_count: fineCount,
                total_collected: totalCollected,
            },
        });
    } catch (err) {
        console.error("Stats Error:", err);
        return res.status(500).json({
            success: false,
            message: "Server Error while fetching stats",
        });
    }
};

/* =====================================================
   @desc    Get all users
   @route   GET /api/admin/users
   @access  Private (Admin)
===================================================== */
exports.getAllUsers = async (req, res) => {
    try {
        // Exclude sensitive fields
        const users = await User.find()
            .select("-password -__v")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: users.length,
            data: users,
        });
    } catch (err) {
        console.error("Get Users Error:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch users",
        });
    }
};

/* =====================================================
   @desc    Delete user
   @route   DELETE /api/admin/users/:id
   @access  Private (Admin)
===================================================== */
exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        // Prevent deleting admin
        if (user.role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin account cannot be deleted",
            });
        }

        await user.deleteOne();

        return res.status(200).json({
            success: true,
            message: "User deleted successfully",
        });
    } catch (err) {
        console.error("Delete User Error:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to delete user",
        });
    }
};
