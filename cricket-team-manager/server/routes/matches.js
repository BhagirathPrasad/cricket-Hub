const express = require("express");
const router = express.Router();

const matchController = require("../controllers/matches");
const { protect, authorize } = require("../middleware/auth");

/* =====================================================
   PUBLIC ROUTES
===================================================== */

/**
 * @route   GET /api/matches
 * @desc    Get all matches
 * @access  Public
 */
router.get("/", matchController.getMatches);


/**
 * @route   GET /api/matches/:id
 * @desc    Get single match
 * @access  Public
 */
router.get("/:id", matchController.getMatch);


/* =====================================================
   PROTECTED ROUTES
===================================================== */

/**
 * Apply authentication for routes below
 */
router.use(protect);


/**
 * @route   POST /api/matches
 * @desc    Create match
 * @access  Leader/Admin
 */
router.post(
    "/",
    authorize("admin", "leader"),
    matchController.createMatch
);


/**
 * @route   DELETE /api/matches/:id
 * @desc    Delete match
 * @access  Leader/Admin
 */
router.delete(
    "/:id",
    authorize("admin", "leader"),
    matchController.deleteMatch
);


module.exports = router;
