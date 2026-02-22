const Message = require("../models/Message");
const asyncHandler = require("../utils/asyncHandler");

const sendResponse = (res, status, success, message, data = null) =>
    res.status(status).json({ success, message, data });

/* =====================================================
   GET MESSAGES FOR A ROOM
   GET /api/messages?room=global
   GET /api/messages?room=team:<teamId>
===================================================== */
exports.getMessages = asyncHandler(async (req, res) => {
    const { room = "global", limit = 50, skip = 0 } = req.query;

    const messages = await Message.find({ room })
        .populate("sender", "username role")
        .sort({ createdAt: 1 })
        .skip(Number(skip))
        .limit(Number(limit))
        .lean();

    sendResponse(res, 200, true, "Messages fetched", { room, messages });
});
