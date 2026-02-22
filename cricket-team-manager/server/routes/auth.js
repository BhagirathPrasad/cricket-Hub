const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth");
const { protect } = require("../middleware/auth");

/* =====================================================
   PUBLIC AUTH ROUTES
===================================================== */

// Register new user
// POST /api/auth/register
router.post("/register", authController.register);

// Login user
// POST /api/auth/login
router.post("/login", authController.login);


/* =====================================================
   PROTECTED AUTH ROUTES
===================================================== */

// Apply authentication middleware once
// (All routes below require login)
router.use(protect);

// Get current logged-in user
// GET /api/auth/me
router.get("/me", authController.getMe);

// Logout user (clear cookie)
router.post("/logout", authController.logout);

// Update profile (NEW ✅)
router.put("/profile", authController.updateProfile);

// Change password (renamed for clarity ✅)
router.put("/change-password", authController.changePassword);

// Delete own account (PRO feature ✅)
router.delete("/delete-account", authController.deleteMyAccount);


/* =====================================================
   OPTIONAL ADVANCED FEATURES
===================================================== */

// Refresh token (future mobile / SPA support)
router.get("/refresh", authController.refreshToken);

module.exports = router;
