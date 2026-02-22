const mongoose = require("mongoose");

const FineSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        team: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            required: true,
            index: true
        },

        match: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Match",
            default: null
        },

        amount: {
            type: Number,
            required: [true, "Fine amount is required"],
            min: [1, "Fine amount must be greater than 0"]
        },

        reason: {
            type: String,
            required: [true, "Fine reason is required"],
            trim: true,
            maxlength: [200, "Reason cannot exceed 200 characters"]
        },

        status: {
            type: String,
            enum: ["pending", "paid", "waived"],
            default: "pending",
            index: true
        },

        paymentDetails: {
            paidAt: Date,
            paidBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            },
            transactionId: String
        }

    },
    {
        timestamps: true, // automatically adds createdAt & updatedAt
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

/* =====================================================
   INDEXES (Performance Optimization)
===================================================== */
FineSchema.index({ team: 1, user: 1 });
FineSchema.index({ createdAt: -1 });

/* =====================================================
   VIRTUAL FIELD
   (frontend can directly know payment state)
===================================================== */
FineSchema.virtual("isPaid").get(function () {
    return this.status === "paid";
});

/* =====================================================
   INSTANCE METHOD
   Mark fine as paid
===================================================== */
FineSchema.methods.markAsPaid = async function (paidBy, transactionId) {

    this.status = "paid";
    this.paymentDetails = {
        paidAt: new Date(),
        paidBy,
        transactionId
    };

    return this.save();
};

/* =====================================================
   INSTANCE METHOD
   Waive fine (admin/leader action)
===================================================== */
FineSchema.methods.waiveFine = async function () {
    this.status = "waived";
    return this.save();
};

/* =====================================================
   STATIC METHOD
   Get total unpaid fines for a user
===================================================== */
FineSchema.statics.getUserPendingAmount = async function (userId) {

    const result = await this.aggregate([
        {
            $match: {
                user: new mongoose.Types.ObjectId(userId),
                status: "pending"
            }
        },
        {
            $group: {
                _id: null,
                total: { $sum: "$amount" }
            }
        }
    ]);

    return result[0]?.total || 0;
};

/* =====================================================
   STATIC METHOD
   Team fine summary (dashboard ready)
===================================================== */
FineSchema.statics.getTeamFineStats = async function (teamId) {

    return this.aggregate([
        {
            $match: { team: new mongoose.Types.ObjectId(teamId) }
        },
        {
            $group: {
                _id: "$status",
                totalAmount: { $sum: "$amount" },
                count: { $sum: 1 }
            }
        }
    ]);
};

/* =====================================================
   PRE SAVE HOOK
   (Auto clean payment info if unpaid)
===================================================== */
FineSchema.pre("save", function () {
    if (this.status !== "paid") {
        this.paymentDetails = undefined;
    }
});

module.exports = mongoose.model("Fine", FineSchema);
