const Fine = require("../models/Fine");
const Team = require("../models/Team");

/* =====================================================
   @desc    Get fines
   @route   GET /api/fines
   @access  Private
===================================================== */
exports.getFines = async (req, res) => {
    try {
        let filter = {};

        // ADMIN → see everything
        if (req.user.role === "admin") {
            filter = {};
        }

        // LEADER → fines of their team
        else if (req.user.role === "leader") {
            const team = await Team.findOne({ leader: req.user.id });

            if (!team) {
                return res.status(404).json({
                    success: false,
                    message: "Leader does not manage any team",
                });
            }

            filter.team = team._id;
        }

        // PLAYER → only own fines
        else {
            filter.user = req.user.id;
        }

        const fines = await Fine.find(filter)
            .populate("user", "username email")
            .populate("match", "date opponent")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: fines.length,
            data: fines,
        });
    } catch (err) {
        console.error("Get Fines Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to fetch fines",
        });
    }
};

/* =====================================================
   @desc    Create fine
   @route   POST /api/fines
   @access  Private (Leader/Admin)
===================================================== */
exports.createFine = async (req, res) => {
    try {
        let teamId = req.body.team;

        // Leader → auto assign their team
        if (req.user.role === "leader") {
            const team = await Team.findOne({ leader: req.user.id });

            if (!team) {
                return res.status(403).json({
                    success: false,
                    message: "You are not leading any team",
                });
            }

            teamId = team._id;

            // Ensure fined user belongs to leader's team
            const isMember = team.members.includes(req.body.user);
            if (!isMember) {
                return res.status(403).json({
                    success: false,
                    message: "Player does not belong to your team",
                });
            }
        }

        // Admin must provide team
        if (!teamId) {
            return res.status(400).json({
                success: false,
                message: "Team ID is required",
            });
        }

        const fine = await Fine.create({
            ...req.body,
            team: teamId,
        });

        const populatedFine = await fine.populate(
            "user",
            "username email"
        );

        res.status(201).json({
            success: true,
            data: populatedFine,
        });
    } catch (err) {
        console.error("Create Fine Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to create fine",
        });
    }
};

/* =====================================================
   @desc    Mark fine as paid
   @route   PUT /api/fines/:id/pay
   @access  Private (Leader/Admin)
===================================================== */
exports.payFine = async (req, res) => {
    try {
        const fine = await Fine.findById(req.params.id);

        if (!fine) {
            return res.status(404).json({
                success: false,
                message: "Fine not found",
            });
        }

        // ADMIN → allowed
        if (req.user.role !== "admin") {
            const team = await Team.findById(fine.team);

            if (
                !team ||
                team.leader.toString() !== req.user.id
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Not authorized to update this fine",
                });
            }
        }

        fine.isPaid = true;
        fine.paidAt = new Date();

        await fine.save();

        res.status(200).json({
            success: true,
            data: fine,
        });
    } catch (err) {
        console.error("Pay Fine Error:", err);
        res.status(500).json({
            success: false,
            message: "Failed to update fine",
        });
    }
};
