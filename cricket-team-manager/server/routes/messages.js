const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const { getMessages } = require("../controllers/messages");

// All message routes require auth
router.use(protect);

// GET /api/messages?room=global
router.get("/", getMessages);

module.exports = router;
