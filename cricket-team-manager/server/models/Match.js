const mongoose = require("mongoose");

const MatchSchema = new mongoose.Schema(
    {
        team: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            required: true,
            index: true
        },

        opponent: {
            type: String,
            required: [true, "Opponent name is required"],
            trim: true,
            maxlength: [100, "Opponent name cannot exceed 100 characters"]
        },

        date: {
            type: Date,
            required: [true, "Match date & time is required"],
            index: true
        },

        status: {
            type: String,
            enum: ["upcoming", "completed", "cancelled"],
            default: "upcoming",
        },

        time: {
            type: String, // e.g. "3:00 PM"
            default: ""
        },

        // LOCATION (optional)
        location: {
            address: { type: String, default: "" },
            type: {
                type: String,
                enum: ["Point"],
                default: "Point"
            },
            coordinates: {
                type: [Number], // [longitude, latitude]
                default: [0, 0]
            },
            formattedAddress: String,
            city: String,
            country: String
        }

    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

/* =====================================================
   INDEXES (Performance Optimization)
===================================================== */
MatchSchema.index({ team: 1, date: 1 });
MatchSchema.index({ status: 1 });

/* =====================================================
   VIRTUAL FIELD
   Check if match is upcoming
===================================================== */
MatchSchema.virtual("isUpcoming").get(function () {
    return this.date > new Date();
});

/* =====================================================
   VIRTUAL FIELD
   Check if match already finished (time based)
===================================================== */
MatchSchema.virtual("isPast").get(function () {
    return this.date < new Date();
});

/* =====================================================
   INSTANCE METHOD
   Mark match as completed
===================================================== */
MatchSchema.methods.markCompleted = async function () {
    this.status = "completed";
    return this.save();
};

/* =====================================================
   INSTANCE METHOD
   Cancel match
===================================================== */
MatchSchema.methods.cancelMatch = async function () {
    this.status = "cancelled";
    return this.save();
};

/* =====================================================
   STATIC METHOD
   Get upcoming matches for a team
===================================================== */
MatchSchema.statics.getUpcomingMatches = function (teamId) {
    return this.find({
        team: teamId,
        date: { $gte: new Date() },
        status: "scheduled"
    }).sort({ date: 1 });
};

/* =====================================================
   STATIC METHOD
   Dashboard statistics
===================================================== */
MatchSchema.statics.getTeamMatchStats = async function (teamId) {

    return this.aggregate([
        {
            $match: {
                team: new mongoose.Types.ObjectId(teamId)
            }
        },
        {
            $group: {
                _id: "$status",
                total: { $sum: 1 }
            }
        }
    ]);
};

/* =====================================================
   PRE SAVE HOOK
   Auto update status if date already passed
===================================================== */
MatchSchema.pre("save", function () {
    if (this.date < new Date() && this.status === "upcoming") {
        this.status = "completed";
    }
});

module.exports = mongoose.model("Match", MatchSchema);
