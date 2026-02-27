const mongoose = require("mongoose");

const TeamSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Please add team name"],
            trim: true,
            minlength: 3,
            maxlength: 50,
            unique: true,
        },

        description: {
            type: String,
            trim: true,
            maxlength: 200,
            default: "",
        },

        leader: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        members: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }],

        joinRequests: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }],

        maxMembers: {
            type: Number,
            default: 11,
            min: 1,
            max: 30
        },

        isActive: {
            type: Boolean,
            default: true,
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

/* =====================================================
   INDEXES (Query Performance 🚀)
===================================================== */
TeamSchema.index({ leader: 1 });
TeamSchema.index({ members: 1 });
TeamSchema.index({ isActive: 1 });

/* =====================================================
   VIRTUALS
===================================================== */

// Total members
TeamSchema.virtual("memberCount").get(function () {
    return this.members.length;
});

// Available slots
TeamSchema.virtual("availableSlots").get(function () {
    return this.maxMembers - this.members.length;
});

/* =====================================================
   MIDDLEWARE
===================================================== */

// Ensure leader is always part of members
TeamSchema.pre("save", function () {
    if (this.isNew && this.leader) {
        if (!this.members.includes(this.leader)) {
            this.members.push(this.leader);
        }
    }
});

/* =====================================================
   INSTANCE METHODS
===================================================== */

// Check if team is full
TeamSchema.methods.isFull = function () {
    return this.members.length >= this.maxMembers;
};

// Check if user is leader
TeamSchema.methods.isLeader = function (userId) {
    return this.leader.toString() === userId.toString();
};

// Check membership
TeamSchema.methods.hasMember = function (userId) {
    return this.members.some(
        member => member.toString() === userId.toString()
    );
};

/*
   Add member safely (business logic inside model)
*/
TeamSchema.methods.addMember = async function (userId) {

    if (this.isFull()) {
        throw new Error("Team is already full");
    }

    if (this.hasMember(userId)) {
        throw new Error("User already in team");
    }

    this.members.push(userId);
    this.joinRequests.pull(userId);

    return this.save();
};

/*
   Remove member safely
*/
TeamSchema.methods.removeMember = async function (userId) {

    if (this.isLeader(userId)) {
        throw new Error("Leader cannot be removed");
    }

    this.members.pull(userId);
    return this.save();
};

/*
   Add join request
*/
TeamSchema.methods.addJoinRequest = async function (userId) {

    if (this.hasMember(userId)) {
        throw new Error("User already a member");
    }

    if (this.joinRequests.includes(userId)) {
        throw new Error("Join request already sent");
    }

    this.joinRequests.push(userId);
    return this.save();
};

/* =====================================================
   STATIC METHODS (MODEL LEVEL)
===================================================== */

/*
   Get teams led by user
*/
TeamSchema.statics.getTeamsByLeader = function (leaderId) {
    return this.find({ leader: leaderId, isActive: true });
};

/*
   Get teams where user is member
*/
TeamSchema.statics.getUserTeams = function (userId) {
    return this.find({
        members: userId,
        isActive: true
    });
};

/*
   Team statistics (for admin dashboard)
*/
TeamSchema.statics.getTeamStats = async function () {
    return this.aggregate([
        {
            $project: {
                name: 1,
                memberCount: { $size: "$members" }
            }
        }
    ]);
};

/* =====================================================
   QUERY HELPERS (Very Pro Feature)
===================================================== */

// Example:
// Team.find().active()
TeamSchema.query.active = function () {
    return this.where({ isActive: true });
};

module.exports =
    mongoose.models.Team || mongoose.model("Team", TeamSchema);
