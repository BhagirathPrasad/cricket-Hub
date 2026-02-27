const express = require("express");
const router = express.Router();

/* =====================================================
   CONTROLLERS
===================================================== */
const {
   getTeams,
   getTeam,
   getMyTeam,
   createTeam,
   joinTeamRequest,
   cancelJoinRequest,
   leaveTeam,
   approveJoinRequest,
   rejectJoinRequest,
   removeMember,
   transferLeadership,
   deleteTeam
} = require("../controllers/teams");

/* =====================================================
   MIDDLEWARE
===================================================== */
const { protect, authorize } = require("../middleware/auth");


/* =====================================================
   PUBLIC ROUTES
===================================================== */

// GET all teams
// GET /api/teams
router.get("/", getTeams);

// GET logged-in leader's own team
// GET /api/teams/my-team  — MUST be before /:id
router.get("/my-team", protect, getMyTeam);

// GET single team
// GET /api/teams/:id
router.get("/:id", getTeam);


/* =====================================================
   PROTECTED ROUTES (AUTH REQUIRED)
===================================================== */

router.use(protect); // everything below requires login


/* ---------- LEADER ACTIONS ---------- */

// Create team (leader/admin only)
// POST /api/teams
router.post("/", authorize("leader", "admin"), createTeam);


/* ---------- PLAYER ACTIONS ---------- */

// Send join request
// POST /api/teams/:id/join
router.post("/:id/join", joinTeamRequest);

// Leave a team
// POST /api/teams/:id/leave
router.post("/:id/leave", leaveTeam);


/* ---------- LEADER / ADMIN ONLY ---------- */
// PUT /api/teams/:id/approve
router.put(
   "/:id/approve",
   authorize("leader", "admin"),
   approveJoinRequest
);

// Reject join request
// PUT /api/teams/:id/reject
router.put(
   "/:id/reject",
   authorize("leader", "admin"),
   rejectJoinRequest
);

// Remove member
// PUT /api/teams/:id/remove
router.put(
   "/:id/remove",
   authorize("leader", "admin"),
   removeMember
);

// Transfer leadership
// PUT /api/teams/:id/transfer
router.put(
   "/:id/transfer",
   authorize("leader"),
   transferLeadership
);

// Cancel own join request
// POST /api/teams/:id/cancel
router.post("/:id/cancel", cancelJoinRequest);

// Delete team (leader or admin)
// DELETE /api/teams/:id
router.delete(
   "/:id",
   authorize("leader", "admin"),
   deleteTeam
);

module.exports = router;
