import { useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

/* =====================================================
   HELPER FUNCTIONS (PRO LEVEL)
===================================================== */

// Parse API errors safely
const handleApiError = (err, fallback = "Something went wrong") => {
    console.error(err);
    return (
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        fallback
    );
};

// Validate register form
const validateRegisterForm = (formData) => {
    if (!formData.username.trim())
        return "Username is required";

    if (!formData.email.includes("@"))
        return "Enter a valid email address";

    if (formData.password.length < 6)
        return "Password must be at least 6 characters";

    if (formData.password !== formData.confirmPassword)
        return "Passwords do not match";

    return null;
};

// Build API payload (decouple UI from API)
const buildRegisterPayload = ({
    username,
    email,
    password,
    role,
}) => ({
    username: username.trim(),
    email: email.trim(),
    password,
    role,
});

/* =====================================================
   COMPONENT
===================================================== */

const Register = () => {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "player",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    /* ---------------- INPUT CHANGE ---------------- */

    const handleInputChange = useCallback((e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value,
        }));
    }, []);

    /* ---------------- PASSWORD TOGGLE ---------------- */

    const togglePasswordVisibility = () => {
        setShowPassword(prev => !prev);
    };

    /* ---------------- SUBMIT ---------------- */

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        // Validation
        const validationError = validateRegisterForm(formData);
        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);

        try {
            const payload = buildRegisterPayload(formData);

            const res = await register(payload);

            if (res?.success) {
                navigate("/dashboard");
            } else {
                setError(res?.error || "Registration failed");
            }

        } catch (err) {
            setError(handleApiError(err));
        } finally {
            setLoading(false);
        }
    };

    /* =====================================================
       UI
    ===================================================== */

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100 px-4">
            <div className="w-full max-w-md p-8 bg-white rounded-xl shadow-lg">

                <h2 className="text-2xl font-bold text-center mb-6">
                    Create Account 🚀
                </h2>

                {error && (
                    <div className="mb-4 p-3 text-sm text-red-700 bg-red-100 rounded">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">

                    {/* Username */}
                    <InputField
                        label="Username"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        placeholder="Enter username"
                    />

                    {/* Email */}
                    <InputField
                        label="Email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="Enter email"
                    />

                    {/* Password */}
                    <div>
                        <label className="block text-sm font-medium mb-1">
                            Password
                        </label>

                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none"
                                required
                            />

                            <button
                                type="button"
                                onClick={togglePasswordVisibility}
                                className="absolute right-3 top-2 text-sm text-gray-500"
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <InputField
                        label="Confirm Password"
                        type="password"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        placeholder="Confirm password"
                    />

                    {/* Role */}
                    <div>
                        <label className="block text-sm font-medium mb-1">
                            Role
                        </label>
                        <select
                            name="role"
                            value={formData.role}
                            onChange={handleInputChange}
                            className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none"
                        >
                            <option value="player">Player</option>
                            <option value="leader">Team Leader</option>
                        </select>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-2 font-semibold text-white rounded transition
                        ${loading
                                ? "bg-blue-400 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-700"
                            }`}
                    >
                        {loading ? "Creating Account..." : "Register"}
                    </button>
                </form>

                <p className="text-sm text-center mt-6">
                    Already have an account?{" "}
                    <Link
                        to="/login"
                        className="text-blue-600 font-medium hover:underline"
                    >
                        Login
                    </Link>
                </p>
            </div>
        </div>
    );
};

/* =====================================================
   REUSABLE INPUT COMPONENT (PRO PATTERN)
===================================================== */

const InputField = ({
    label,
    type = "text",
    name,
    value,
    onChange,
    placeholder,
}) => (
    <div>
        <label className="block text-sm font-medium mb-1">
            {label}
        </label>
        <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            required
            className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-400 outline-none"
        />
    </div>
);

export default Register;
