const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const ROLES = require("../constants/roles");

const UserSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: [true, "Please add a username"],
            unique: true,
            trim: true,
            minlength: 3,
            maxlength: 20,
            lowercase: true,
        },

        email: {
            type: String,
            required: [true, "Please add an email"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                "Please add a valid email"
            ],
        },

        role: {
            type: String,
            enum: Object.values(ROLES),
            default: ROLES.PLAYER,
            index: true
        },

        password: {
            type: String,
            required: [true, "Please add a password"],
            minlength: 6,
            select: false
        },

        team: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            default: null,
            index: true
        },

        isActive: {
            type: Boolean,
            default: true
        },

        passwordChangedAt: Date,

        resetPasswordToken: String,
        resetPasswordExpire: Date
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

/* =====================================================
   INDEXES (Performance 🚀)
===================================================== */
// UserSchema.index({ email: 1 });
// UserSchema.index({ username: 1 });

/* =====================================================
   PASSWORD HASHING MIDDLEWARE
===================================================== */

UserSchema.pre("save", async function () {

    // Only hash if password modified
    if (!this.isModified("password")) return;

    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);

    // Track password change time
    this.passwordChangedAt = Date.now() - 1000;
});

/* =====================================================
   INSTANCE METHODS
===================================================== */

/**
 * Compare password
 */
UserSchema.methods.matchPassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

/**
 * Generate JWT token
 */
UserSchema.methods.getSignedJwtToken = function () {

    return jwt.sign(
        {
            id: this._id,
            role: this.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRE || "7d"
        }
    );
};

/**
 * Check if password changed after token issued
 */
UserSchema.methods.changedPasswordAfter = function (JWTTimestamp) {

    if (this.passwordChangedAt) {
        const changedTimestamp =
            parseInt(this.passwordChangedAt.getTime() / 1000, 10);

        return JWTTimestamp < changedTimestamp;
    }

    return false;
};

/**
 * Create password reset token
 */
UserSchema.methods.createPasswordResetToken = function () {

    const resetToken = crypto.randomBytes(32).toString("hex");

    this.resetPasswordToken =
        crypto.createHash("sha256").update(resetToken).digest("hex");

    this.resetPasswordExpire =
        Date.now() + 10 * 60 * 1000; // 10 minutes

    return resetToken;
};

/**
 * Check role helpers (clean controllers)
 */
UserSchema.methods.isAdmin = function () {
    return this.role === ROLES.ADMIN;
};

UserSchema.methods.isLeader = function () {
    return this.role === ROLES.LEADER;
};

/* =====================================================
   STATIC METHODS (MODEL LEVEL)
===================================================== */

/**
 * Get active users only
 */
UserSchema.statics.getActiveUsers = function () {
    return this.find({ isActive: true });
};

/**
 * Find user safely (without password)
 */
UserSchema.statics.findPublicById = function (id) {
    return this.findById(id).select("-password -__v");
};

/* =====================================================
   QUERY HELPERS (Senior Feature)
===================================================== */

// User.find().players()
UserSchema.query.players = function () {
    return this.where({ role: ROLES.PLAYER });
};

UserSchema.query.leaders = function () {
    return this.where({ role: ROLES.LEADER });
};

module.exports =
    mongoose.models.User || mongoose.model("User", UserSchema);
