const Team = require("../models/Team");
const User = require("../models/User");

/* =====================================================
   @desc    Get all teams
   @route   GET /api/teams
   @access  Public
===================================================== */
exports.getTeams = async (req, res) => {
    try {
        const teams = await Team.find()
            .populate("leader", "_id username email")
            .populate("members", "_id username email")
            .populate("joinRequests", "_id username email")
            .lean();

        res.status(200).json({
            success: true,
            count: teams.length,
            data: teams,
        });
    } catch (err) {
        console.error("Get Teams Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to fetch teams",
        });
    }
};

/* =====================================================
   @desc    Get single team
   @route   GET /api/teams/:id
   @access  Public
===================================================== */
exports.getTeam = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id)
            .populate("leader", "_id username email")
            .populate("members", "_id username email")
            .populate("joinRequests", "_id username email")
            .lean();

        if (!team) {
            return res.status(404).json({
                success: false,
                message: "Team not found",
            });
        }

        res.status(200).json({
            success: true,
            data: team,
        });
    } catch (err) {
        console.error("Get Team Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to fetch team",
        });
    }
};

/* =====================================================
   @desc    Create new team
   @route   POST /api/teams
   @access  Private
===================================================== */
exports.createTeam = async (req, res) => {
    try {
        const existingTeam = await Team.findOne({ leader: req.user.id });

        // Non-admin can create only one team
        if (existingTeam && req.user.role !== "admin") {
            return res.status(400).json({
                success: false,
                message: "You already lead a team",
            });
        }

        const team = await Team.create({
            ...req.body,
            leader: req.user.id,
            members: [req.user.id], // Add leader to members
        });

        // Update user role + team
        if (req.user.role !== "admin") {
            await User.findByIdAndUpdate(req.user.id, {
                role: "leader",
                team: team._id,
            });
        }

        res.status(201).json({
            success: true,
            data: team,
        });
    } catch (err) {
        console.error("Create Team Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to create team",
        });
    }
};

/* =====================================================
   @desc    Join Team Request
   @route   POST /api/teams/:id/join
   @access  Private
===================================================== */
exports.joinTeamRequest = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: "Team not found",
            });
        }

        // Prevent duplicate request/member
        const alreadyMember = team.members.includes(req.user.id);
        const alreadyRequested = team.joinRequests.includes(req.user.id);

        if (alreadyMember || alreadyRequested) {
            return res.status(400).json({
                success: false,
                message: "Already joined or request pending",
            });
        }

        // Atomic safe update
        await Team.findByIdAndUpdate(req.params.id, {
            $addToSet: { joinRequests: req.user.id },
        });

        res.status(200).json({
            success: true,
            message: "Join request sent successfully",
        });
    } catch (err) {
        console.error("Join Team Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to send join request",
        });
    }
};

/* =====================================================
   @desc    Approve Join Request
   @route   PUT /api/teams/:id/approve
   @access  Private (Leader/Admin)
===================================================== */
exports.approveJoinRequest = async (req, res) => {
    try {
        const { userId } = req.body;

        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: "Team not found",
            });
        }

        // Authorization
        const isLeader = team.leader.toString() === req.user.id;
        if (!isLeader && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Not authorized",
            });
        }

        if (!team.joinRequests.includes(userId)) {
            return res.status(400).json({
                success: false,
                message: "User has not requested to join",
            });
        }

        // Atomic updates
        await Team.findByIdAndUpdate(req.params.id, {
            $pull: { joinRequests: userId },
            $addToSet: { members: userId },
        });

        await User.findByIdAndUpdate(userId, {
            team: team._id,
        });

        res.status(200).json({
            success: true,
            message: "User approved successfully",
        });
    } catch (err) {
        console.error("Approve Request Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to approve request",
        });
    }
};
