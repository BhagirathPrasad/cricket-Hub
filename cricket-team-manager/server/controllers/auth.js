const User = require("../models/User");
const ROLES = require("../constants/roles");

/* =====================================================
   COMMON HELPERS (PRO LEVEL)
===================================================== */

// Async wrapper (removes try/catch everywhere)
const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Standard API response format
const sendResponse = (res, status, success, message, data = null) => {
    res.status(status).json({
        success,
        message,
        data,
    });
};

// Remove sensitive data before sending user
const sanitizeUser = (user) => ({
    _id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    team: user.team ?? null,
    isActive: user.isActive ?? true,
});

/* =====================================================
   JWT TOKEN RESPONSE HELPER
===================================================== */
const sendTokenResponse = (user, statusCode, res) => {
    const token = user.getSignedJwtToken();

    const expireDays =
        parseInt(process.env.JWT_COOKIE_EXPIRE, 10) || 30;

    const cookieOptions = {
        expires: new Date(
            Date.now() + expireDays * 24 * 60 * 60 * 1000
        ),
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
    };

    res
        .status(statusCode)
        .cookie("token", token, cookieOptions)
        .json({
            success: true,
            token,
            user: sanitizeUser(user),
        });
};

/* =====================================================
   INPUT VALIDATION HELPER
===================================================== */
const validateFields = (fields = []) => {
    return fields.every(
        (field) =>
            field !== undefined &&
            field !== null &&
            field !== ""
    );
};

/* =====================================================
   REGISTER USER
   POST /api/auth/register
===================================================== */
exports.register = asyncHandler(async (req, res) => {
    const { username, email, password, role = ROLES.PLAYER } = req.body;

    if (!validateFields([username, email, password])) {
        return sendResponse(
            res,
            400,
            false,
            "All required fields must be provided"
        );
    }

    const existingUser = await User.findOne({
        $or: [{ email }, { username }],
    });

    if (existingUser) {
        return sendResponse(
            res,
            409,
            false,
            "Username or email already exists"
        );
    }

    const user = await User.create({
        username,
        email,
        password,
        role,
    });

    sendTokenResponse(user, 201, res);
});

/* =====================================================
   LOGIN USER
   POST /api/auth/login
===================================================== */
exports.login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!validateFields([email, password])) {
        return sendResponse(
            res,
            400,
            false,
            "Please provide email and password"
        );
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
        return sendResponse(
            res,
            401,
            false,
            "Invalid credentials"
        );
    }

    sendTokenResponse(user, 200, res);
});

/* =====================================================
   LOGOUT USER
   POST /api/auth/logout
===================================================== */
exports.logout = asyncHandler(async (req, res) => {
    res.cookie("token", "none", {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true,
    });

    sendResponse(res, 200, true, "Logged out successfully");
});

/* =====================================================
   REFRESH TOKEN (NEW ✅)
   GET /api/auth/refresh
===================================================== */
exports.refreshToken = asyncHandler(async (req, res) => {

    const user = await User.findById(req.user.id);

    if (!user) {
        return sendResponse(res, 404, false, "User not found");
    }

    // issue new JWT
    sendTokenResponse(user, 200, res);
});

/* =====================================================
   GET CURRENT USER
   GET /api/auth/me
===================================================== */
exports.getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id)
        .select("-password")
        .lean();

    if (!user) {
        return sendResponse(res, 404, false, "User not found");
    }

    sendResponse(res, 200, true, "User fetched", user);
});

/* =====================================================
   UPDATE PROFILE
   PUT /api/auth/profile
===================================================== */
exports.updateProfile = asyncHandler(async (req, res) => {
    const { username, email } = req.body;

    if (!validateFields([username, email])) {
        return sendResponse(
            res,
            400,
            false,
            "Username and email required"
        );
    }

    const user = await User.findByIdAndUpdate(
        req.user.id,
        { username, email },
        { new: true, runValidators: true }
    ).select("-password");

    sendResponse(res, 200, true, "Profile updated", user);
});

/* =====================================================
   CHANGE PASSWORD
   PUT /api/auth/change-password
===================================================== */
exports.changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!validateFields([currentPassword, newPassword])) {
        return sendResponse(
            res,
            400,
            false,
            "Both passwords are required"
        );
    }

    const user = await User.findById(req.user.id)
        .select("+password");

    if (!user || !(await user.matchPassword(currentPassword))) {
        return sendResponse(
            res,
            401,
            false,
            "Current password incorrect"
        );
    }

    user.password = newPassword;
    await user.save();

    sendResponse(res, 200, true, "Password updated successfully");
});

/* =====================================================
   DELETE ACCOUNT (SELF)
   DELETE /api/auth/delete-account
===================================================== */
exports.deleteMyAccount = asyncHandler(async (req, res) => {
    await User.findByIdAndDelete(req.user.id);

    res.cookie("token", "none", {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true,
    });

    sendResponse(res, 200, true, "Account deleted successfully");
});
