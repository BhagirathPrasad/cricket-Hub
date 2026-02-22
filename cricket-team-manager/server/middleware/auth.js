const jwt = require('jsonwebtoken');
const User = require('../models/User');

/* =====================================================
   HELPER: Send standardized error response
===================================================== */
const sendAuthError = (res, status = 401, message = 'Not authorized') => {
    return res.status(status).json({
        success: false,
        error: message,
    });
};

/* =====================================================
   PROTECT ROUTE MIDDLEWARE
   - Checks JWT from headers or cookies
   - Attaches user to req.user
===================================================== */
exports.protect = async (req, res, next) => {
    let token;

    // 1️⃣ Check header
    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        token = req.headers.authorization.split(' ')[1];
    }
    // 2️⃣ Optional: Check cookie
    else if (req.cookies?.token) {
        token = req.cookies.token;
    }

    if (!token) {
        return sendAuthError(res, 401, 'No token, authorization denied');
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (process.env.NODE_ENV === 'development') {
            console.log('🔐 Decoded JWT:', decoded);
        }

        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return sendAuthError(res, 401, 'User not found');
        }

        req.user = user;
        next();
    } catch (err) {
        return sendAuthError(res, 401, 'Token invalid or expired');
    }
};

/* =====================================================
   ROLE-BASED AUTHORIZATION
   Usage: authorize('admin', 'leader')
===================================================== */
exports.authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return sendAuthError(res, 401, 'No user found for authorization');
        }

        if (!roles.includes(req.user.role)) {
            return sendAuthError(
                res,
                403,
                `User role '${req.user.role}' is not authorized to access this route`
            );
        }

        next();
    };
};
