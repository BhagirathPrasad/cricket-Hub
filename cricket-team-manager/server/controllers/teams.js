const Team = require("../models/Team");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

/* ============================================
   Helper: team population config
============================================ */
const teamPopulate = [
    { path: "leader", select: "username email" },
    { path: "members", select: "username email" },
    { path: "joinRequests", select: "username email" }
];

/* ============================================
   GET MY TEAM (for leader — find by leader ID)
============================================ */
exports.getMyTeam = asyncHandler(async (req, res) => {

    const team = await Team.findOne({ leader: req.user.id })
        .populate(teamPopulate)
        .lean();

    if (!team) {
        return res.status(404).json({ success: false, message: "No team found" });
    }

    res.status(200).json({ success: true, data: team });
});

/* ============================================
   GET ALL TEAMS
============================================ */
exports.getTeams = asyncHandler(async (req, res) => {

    const teams = await Team.find()
        .populate("leader", "username")
        .lean();

    res.status(200).json({
        success: true,
        count: teams.length,
        data: teams
    });
});

/* ============================================
   GET SINGLE TEAM
============================================ */
exports.getTeam = asyncHandler(async (req, res) => {

    const team = await Team.findById(req.params.id)
        .populate(teamPopulate)
        .lean();

    if (!team)
        return res.status(404).json({ success: false, message: "Team not found" });

    res.status(200).json({ success: true, data: team });
});

/* ============================================
   CREATE TEAM
============================================ */
exports.createTeam = asyncHandler(async (req, res) => {

    const existingTeam = await Team.findOne({ leader: req.user.id });

    if (existingTeam && req.user.role !== "admin") {
        return res.status(400).json({
            success: false,
            message: "You already lead a team"
        });
    }

    const team = await Team.create({
        name: req.body.name,
        leader: req.user.id
    });

    await User.findByIdAndUpdate(req.user.id, {
        role: "leader",
        team: team._id
    });

    res.status(201).json({
        success: true,
        data: team
    });
});

/* ============================================
   JOIN TEAM REQUEST
============================================ */
exports.joinTeamRequest = asyncHandler(async (req, res) => {

    // ✅ One-team rule: player cannot join if already in any team
    if (req.user.team) {
        return res.status(400).json({
            success: false,
            message: "You are already a member of a team. Leave your current team first before joining another."
        });
    }

    const team = await Team.findById(req.params.id);
    if (!team)
        return res.status(404).json({ success: false, message: "Team not found" });

    if (
        team.members.includes(req.user.id) ||
        team.joinRequests.includes(req.user.id)
    ) {
        return res.status(400).json({
            success: false,
            message: "You already have a pending request or are a member of this team"
        });
    }

    await Team.findByIdAndUpdate(req.params.id, {
        $addToSet: { joinRequests: req.user.id }
    });

    res.json({ success: true, message: "Join request sent" });
});

/* ============================================
   APPROVE JOIN REQUEST
============================================ */
exports.approveJoinRequest = asyncHandler(async (req, res) => {

    const { userId } = req.body;

    const team = await Team.findById(req.params.id);
    if (!team)
        return res.status(404).json({ success: false, message: "Team not found" });

    const isLeader = team.leader.toString() === req.user.id;
    if (!isLeader && req.user.role !== "admin")
        return res.status(403).json({ success: false, message: "Not authorized" });

    if (!team.joinRequests.includes(userId))
        return res.status(400).json({ success: false, message: "No request found" });

    if (team.members.length >= 11)
        return res.status(400).json({ success: false, message: "Team full" });

    await Team.findByIdAndUpdate(req.params.id, {
        $pull: { joinRequests: userId },
        $addToSet: { members: userId }
    });

    await User.findByIdAndUpdate(userId, { team: team._id });

    res.json({ success: true, message: "User approved" });
});

/* ============================================
   NEW ⭐ REJECT JOIN REQUEST
============================================ */
exports.rejectJoinRequest = asyncHandler(async (req, res) => {

    const { userId } = req.body;

    const team = await Team.findById(req.params.id);
    if (!team)
        return res.status(404).json({ success: false, message: "Team not found" });

    const isLeader = team.leader.toString() === req.user.id;
    if (!isLeader && req.user.role !== "admin")
        return res.status(403).json({ success: false, message: "Not authorized" });

    await Team.findByIdAndUpdate(req.params.id, {
        $pull: { joinRequests: userId }
    });

    res.json({ success: true, message: "Join request rejected" });
});

/* ============================================
   NEW ⭐ CANCEL JOIN REQUEST
============================================ */
exports.cancelJoinRequest = asyncHandler(async (req, res) => {

    await Team.findByIdAndUpdate(req.params.id, {
        $pull: { joinRequests: req.user.id }
    });

    res.json({ success: true, message: "Join request cancelled" });
});

/* ============================================
   NEW ⭐ LEAVE TEAM
============================================ */
exports.leaveTeam = asyncHandler(async (req, res) => {

    const team = await Team.findById(req.params.id);

    if (!team)
        return res.status(404).json({ success: false, message: "Team not found" });

    if (!team.members.some(m => m.toString() === req.user.id))
        return res.status(400).json({
            success: false,
            message: "You are not a member of this team"
        });

    await Team.findByIdAndUpdate(req.params.id, {
        $pull: { members: req.user.id }
    });

    await User.findByIdAndUpdate(req.user.id, {
        team: null
    });

    res.json({ success: true, message: "Left team successfully" });
});

/* ============================================
   REMOVE MEMBER
============================================ */
exports.removeMember = asyncHandler(async (req, res) => {

    const { userId } = req.body;
    const team = await Team.findById(req.params.id);

    const isLeader = team.leader.toString() === req.user.id;
    if (!isLeader && req.user.role !== "admin")
        return res.status(403).json({ success: false, message: "Not authorized" });

    if (userId === team.leader.toString())
        return res.status(400).json({
            success: false,
            message: "Leader cannot be removed"
        });

    await Team.findByIdAndUpdate(req.params.id, {
        $pull: { members: userId }
    });

    await User.findByIdAndUpdate(userId, { team: null });

    res.json({ success: true, message: "Member removed" });
});

/* ============================================
   NEW ⭐ TRANSFER LEADERSHIP
============================================ */
exports.transferLeadership = asyncHandler(async (req, res) => {

    const { newLeaderId } = req.body;
    const team = await Team.findById(req.params.id);

    if (team.leader.toString() !== req.user.id)
        return res.status(403).json({ success: false, message: "Only leader allowed" });

    await Team.findByIdAndUpdate(req.params.id, {
        leader: newLeaderId,
        $addToSet: { members: req.user.id }
    });

    await User.findByIdAndUpdate(newLeaderId, { role: "leader" });

    res.json({ success: true, message: "Leadership transferred" });
});

/* ============================================
   NEW ⭐ DELETE TEAM
============================================ */
exports.deleteTeam = asyncHandler(async (req, res) => {

    const team = await Team.findById(req.params.id);

    const isLeader = team.leader.toString() === req.user.id;
    if (!isLeader && req.user.role !== "admin")
        return res.status(403).json({ success: false });

    await User.updateMany(
        { team: team._id },
        { $set: { team: null, role: "player" } }
    );

    await team.deleteOne();

    res.json({ success: true, message: "Team deleted" });
});
