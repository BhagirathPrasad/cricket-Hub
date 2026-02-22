const express = require("express");
const router = express.Router();

const fineController = require("../controllers/fines");
const { protect, authorize } = require("../middleware/auth");

/* =====================================================
   GLOBAL MIDDLEWARE
   All fine routes require authentication
===================================================== */
router.use(protect);


/* =====================================================
   FINE ROUTES
===================================================== */

/**
 * @route   GET /api/fines
 * @desc    Get fines (team/user based)
 * @access  Private
 */
router.get("/", fineController.getFines);


/**
 * @route   POST /api/fines
 * @desc    Create a fine
 * @access  Leader/Admin
 */
router.post(
   "/",
   authorize("leader", "admin"),
   fineController.createFine
);


/**
 * @route   PUT /api/fines/:id/pay
 * @desc    Mark fine as paid
 * @access  Leader/Admin
 */
router.put(
   "/:id/pay",
   authorize("leader", "admin"),
   fineController.payFine
);


/**
 * PUT /api/fines/:id
 * Update a fine (amount, reason, etc.)
 * Access: Leader/Admin
 */
router.put(
   "/:id",
   authorize("leader", "admin"),
   fineController.updateFine
);

/**
 * DELETE /api/fines/:id
 * Delete a fine
 * Access: Leader/Admin
 */
router.delete(
   "/:id",
   authorize("leader", "admin"),
   fineController.deleteFine
);

module.exports = router;
