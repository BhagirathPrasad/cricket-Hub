const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        room: {
            type: String,
            required: true,
            index: true,
            // "global"  OR  "team:<teamId>"
        },
        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: [1000, "Message too long"],
        },
    },
    { timestamps: true }
);

MessageSchema.index({ room: 1, createdAt: -1 });

module.exports = mongoose.model("Message", MessageSchema);
