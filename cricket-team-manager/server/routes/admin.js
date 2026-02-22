const express = require("express");
const router = express.Router();

const adminController = require("../controllers/admin");
const { protect, authorize } = require("../middleware/auth");

/* =====================================================
   GLOBAL ADMIN PROTECTION
   All routes below require:
   ✅ Logged in user
   ✅ Admin role
===================================================== */
router.use(protect);
router.use(authorize("admin"));

/* =====================================================
   SYSTEM STATS
===================================================== */
// GET /api/admin/stats
router.get("/stats", adminController.getStats);


/* =====================================================
   USER MANAGEMENT
===================================================== */

// GET all users
// GET /api/admin/users
router.get("/users", adminController.getAllUsers);

// DELETE user
// DELETE /api/admin/users/:id
router.delete("/users/:id", adminController.deleteUser);


/* =====================================================
   NEW PRO FEATURES (Recommended)
===================================================== */

// Toggle user active status (ban/unban)
router.patch("/users/:id/toggle-status", adminController.toggleUserStatus);

// Change user role
router.patch("/users/:id/role", adminController.updateUserRole);

// Get single user details
router.get("/users/:id", adminController.getUserById);

module.exports = router;
