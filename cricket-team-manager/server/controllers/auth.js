const User = require("../models/User");

/* =====================================================
   Helper: Send JWT Token Response
===================================================== */
const sendTokenResponse = (user, statusCode, res) => {
    const token = user.getSignedJwtToken();

    // Extract expire days safely (default 30)
    const expireDays =
        parseInt(process.env.JWT_COOKIE_EXPIRE, 10) || 30;

    const cookieOptions = {
        expires: new Date(
            Date.now() + expireDays * 24 * 60 * 60 * 1000
        ),
        httpOnly: true, // prevents XSS attacks
        sameSite: "strict",
    };

    // Secure cookie only in production
    if (process.env.NODE_ENV === "production") {
        cookieOptions.secure = true;
    }

    // Remove sensitive fields before sending
    const safeUser = {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
    };

    return res
        .status(statusCode)
        .cookie("token", token, cookieOptions)
        .json({
            success: true,
            token,
            user: safeUser,
        });
};

/* =====================================================
   @desc    Register user
   @route   POST /api/auth/register
   @access  Public
===================================================== */
exports.register = async (req, res) => {
    try {
        const { username, email, password, role } = req.body;

        // Basic validation
        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields",
            });
        }

        // Check existing user
        const existingUser = await User.findOne({
            $or: [{ email }, { username }],
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Username or email already exists",
            });
        }

        // Create user
        const user = await User.create({
            username,
            email,
            password,
            role,
        });

        sendTokenResponse(user, 201, res);
    } catch (err) {
        console.error("Register Error:", err);
        return res.status(500).json({
            success: false,
            message: "Registration failed",
        });
    }
};

/* =====================================================
   @desc    Login user
   @route   POST /api/auth/login
   @access  Public
===================================================== */
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password",
            });
        }

        // Find user + password field
        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            });
        }

        // Compare password
        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            });
        }

        sendTokenResponse(user, 200, res);
    } catch (err) {
        console.error("Login Error:", err);
        return res.status(500).json({
            success: false,
            message: "Login failed",
        });
    }
};

/* =====================================================
   @desc    Get current logged in user
   @route   GET /api/auth/me
   @access  Private
===================================================== */
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: user,
        });
    } catch (err) {
        console.error("GetMe Error:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch user",
        });
    }
};
