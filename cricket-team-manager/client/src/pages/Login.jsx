import { useState, useCallback, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

/* ── icons ── */
const EyeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        style={{ width: 18, height: 18 }}>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);
const EyeOffIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        style={{ width: 18, height: 18 }}>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
);

const Login = () => {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({ email: "", password: "" });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [focused, setFocused] = useState({});

    const validateForm = () => {
        if (!formData.email.trim() || !formData.password.trim()) return "All fields are required";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) return "Please enter a valid email";
        if (formData.password.length < 6) return "Password must be at least 6 characters";
        return null;
    };

    const handleChange = useCallback((e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setError(null);
    }, []);

    const handleFocus = (name) => setFocused(prev => ({ ...prev, [name]: true }));
    const handleBlur = (name) => setFocused(prev => ({ ...prev, [name]: false }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        const validationError = validateForm();
        if (validationError) { setError(validationError); return; }
        setLoading(true);
        try {
            if (rememberMe) localStorage.setItem("rememberedEmail", formData.email);
            const res = await login(formData.email.trim(), formData.password);
            if (res?.success) navigate("/dashboard", { replace: true });
            else setError(res?.error || "Login failed. Please check your credentials.");
        } catch (err) {
            setError(err?.response?.data?.message || "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const isFormValid = useMemo(() => formData.email && formData.password, [formData]);

    return (
        <div style={styles.wrapper}>
            {/* Animated background blobs */}
            <div style={styles.blob1} />
            <div style={styles.blob2} />
            <div style={styles.blob3} />

            {/* Cricket decorative elements */}
            <div style={styles.decorCircle1} />
            <div style={styles.decorCircle2} />

            <div style={styles.card}>
                {/* Logo + Title */}
                <div style={styles.logoArea}>
                    <div style={styles.logoIcon}>🏏</div>
                    <h1 style={styles.brand}>CricketHub</h1>
                    <p style={styles.tagline}>Team Management Platform</p>
                </div>

                <div style={styles.divider} />

                <h2 style={styles.title}>Welcome Back</h2>
                <p style={styles.subtitle}>Sign in to continue to your dashboard</p>

                {/* Error */}
                {error && (
                    <div style={styles.errorBox}>
                        <span style={{ marginRight: 8 }}>⚠️</span>{error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={styles.form} noValidate>
                    {/* Email */}
                    <div style={styles.fieldGroup}>
                        <label style={styles.label}>Email Address</label>
                        <div style={{
                            ...styles.inputWrap,
                            borderColor: focused.email ? "#22c55e" : error && !formData.email ? "#ef4444" : "rgba(255,255,255,0.15)",
                            boxShadow: focused.email ? "0 0 0 3px rgba(34,197,94,0.2)" : "none"
                        }}>
                            <span style={styles.inputIcon}>📧</span>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                onFocus={() => handleFocus("email")}
                                onBlur={() => handleBlur("email")}
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                                style={styles.input}
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div style={styles.fieldGroup}>
                        <label style={styles.label}>Password</label>
                        <div style={{
                            ...styles.inputWrap,
                            borderColor: focused.password ? "#22c55e" : "rgba(255,255,255,0.15)",
                            boxShadow: focused.password ? "0 0 0 3px rgba(34,197,94,0.2)" : "none"
                        }}>
                            <span style={styles.inputIcon}>🔒</span>
                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                onFocus={() => handleFocus("password")}
                                onBlur={() => handleBlur("password")}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                                style={{ ...styles.input, paddingRight: 48 }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(p => !p)}
                                style={styles.eyeBtn}
                                aria-label="Toggle password visibility"
                            >
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                    </div>

                    {/* Remember Me + Forgot */}
                    <div style={styles.rememberRow}>
                        <label style={styles.checkLabel}>
                            <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={e => setRememberMe(e.target.checked)}
                                style={styles.checkbox}
                            />
                            Remember me
                        </label>
                        <span style={styles.forgotLink}>Forgot password?</span>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading || !isFormValid}
                        style={{
                            ...styles.submitBtn,
                            opacity: loading || !isFormValid ? 0.6 : 1,
                            cursor: loading || !isFormValid ? "not-allowed" : "pointer",
                        }}
                    >
                        {loading ? (
                            <span style={styles.loadingRow}>
                                <span style={styles.spinner} />
                                Signing In...
                            </span>
                        ) : "Sign In →"}
                    </button>
                </form>

                <p style={styles.switchText}>
                    Don't have an account?{" "}
                    <Link to="/register" style={styles.switchLink}>Create one now</Link>
                </p>
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body { font-family: 'Inter', sans-serif; }
                input::placeholder { color: rgba(255,255,255,0.3); }
                input:-webkit-autofill {
                    -webkit-box-shadow: 0 0 0 1000px #1a2332 inset !important;
                    -webkit-text-fill-color: #fff !important;
                }
                @keyframes blobFloat1 {
                    0%, 100% { transform: translate(0,0) scale(1); }
                    50% { transform: translate(30px, -20px) scale(1.05); }
                }
                @keyframes blobFloat2 {
                    0%, 100% { transform: translate(0,0) scale(1.05); }
                    50% { transform: translate(-20px, 30px) scale(1); }
                }
                @keyframes blobFloat3 {
                    0%, 100% { transform: translate(0,0) scale(1); }
                    50% { transform: translate(20px, 20px) scale(1.08); }
                }
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
                @keyframes fadeSlideUp {
                    from { opacity:0; transform: translateY(30px); }
                    to { opacity:1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
};

const styles = {
    wrapper: {
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0a0f1e 0%, #0d1b2a 40%, #0a1628 70%, #051020 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Inter', sans-serif",
        position: "relative",
        overflow: "hidden",
        padding: "20px",
    },
    blob1: {
        position: "absolute",
        top: "-100px",
        left: "-100px",
        width: 500,
        height: 500,
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(34,197,94,0.15) 0%, transparent 70%)",
        animation: "blobFloat1 8s ease-in-out infinite",
        pointerEvents: "none",
    },
    blob2: {
        position: "absolute",
        bottom: "-150px",
        right: "-100px",
        width: 600,
        height: 600,
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(6,182,212,0.1) 0%, transparent 70%)",
        animation: "blobFloat2 10s ease-in-out infinite",
        pointerEvents: "none",
    },
    blob3: {
        position: "absolute",
        top: "50%",
        left: "60%",
        width: 300,
        height: 300,
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)",
        animation: "blobFloat3 7s ease-in-out infinite",
        pointerEvents: "none",
    },
    decorCircle1: {
        position: "absolute",
        top: "10%",
        right: "5%",
        width: 120,
        height: 120,
        borderRadius: "50%",
        border: "2px solid rgba(34,197,94,0.1)",
        pointerEvents: "none",
    },
    decorCircle2: {
        position: "absolute",
        bottom: "15%",
        left: "5%",
        width: 80,
        height: 80,
        borderRadius: "50%",
        border: "2px solid rgba(6,182,212,0.1)",
        pointerEvents: "none",
    },
    card: {
        width: "100%",
        maxWidth: 440,
        background: "rgba(255,255,255,0.04)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 24,
        padding: "40px 36px",
        boxShadow: "0 32px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)",
        animation: "fadeSlideUp 0.6s ease both",
        position: "relative",
        zIndex: 1,
    },
    logoArea: {
        textAlign: "center",
        marginBottom: 20,
    },
    logoIcon: {
        fontSize: 44,
        marginBottom: 8,
    },
    brand: {
        fontSize: 26,
        fontWeight: 800,
        background: "linear-gradient(135deg, #22c55e, #06b6d4)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        letterSpacing: "-0.5px",
    },
    tagline: {
        color: "rgba(255,255,255,0.4)",
        fontSize: 12,
        marginTop: 4,
        letterSpacing: 1,
        textTransform: "uppercase",
    },
    divider: {
        height: 1,
        background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)",
        margin: "20px 0",
    },
    title: {
        fontSize: 24,
        fontWeight: 700,
        color: "#fff",
        textAlign: "center",
        marginBottom: 6,
    },
    subtitle: {
        color: "rgba(255,255,255,0.45)",
        fontSize: 13,
        textAlign: "center",
        marginBottom: 28,
    },
    errorBox: {
        background: "rgba(239,68,68,0.12)",
        border: "1px solid rgba(239,68,68,0.3)",
        borderRadius: 10,
        padding: "10px 14px",
        color: "#fca5a5",
        fontSize: 13,
        marginBottom: 20,
        display: "flex",
        alignItems: "center",
    },
    form: {
        display: "flex",
        flexDirection: "column",
        gap: 18,
    },
    fieldGroup: {
        display: "flex",
        flexDirection: "column",
        gap: 6,
    },
    label: {
        fontSize: 13,
        fontWeight: 600,
        color: "rgba(255,255,255,0.7)",
        letterSpacing: "0.3px",
    },
    inputWrap: {
        display: "flex",
        alignItems: "center",
        background: "rgba(255,255,255,0.05)",
        border: "1.5px solid rgba(255,255,255,0.15)",
        borderRadius: 12,
        transition: "border-color 0.2s, box-shadow 0.2s",
        overflow: "hidden",
    },
    inputIcon: {
        padding: "0 12px",
        fontSize: 16,
        flexShrink: 0,
    },
    input: {
        flex: 1,
        background: "transparent",
        border: "none",
        outline: "none",
        color: "#fff",
        fontSize: 14,
        padding: "13px 12px 13px 0",
        fontFamily: "'Inter', sans-serif",
        width: "100%",
    },
    eyeBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "rgba(255,255,255,0.4)",
        padding: "0 14px",
        display: "flex",
        alignItems: "center",
        transition: "color 0.2s",
        flexShrink: 0,
    },
    rememberRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
    },
    checkLabel: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        color: "rgba(255,255,255,0.55)",
        fontSize: 13,
        cursor: "pointer",
        fontWeight: 500,
    },
    checkbox: {
        width: 16,
        height: 16,
        accentColor: "#22c55e",
        cursor: "pointer",
    },
    forgotLink: {
        color: "#22c55e",
        fontSize: 13,
        cursor: "pointer",
        fontWeight: 500,
        transition: "opacity 0.2s",
    },
    submitBtn: {
        width: "100%",
        padding: "14px",
        background: "linear-gradient(135deg, #16a34a, #22c55e)",
        border: "none",
        borderRadius: 12,
        color: "#fff",
        fontSize: 15,
        fontWeight: 700,
        cursor: "pointer",
        letterSpacing: "0.3px",
        transition: "opacity 0.2s, transform 0.2s",
        marginTop: 4,
        fontFamily: "'Inter', sans-serif",
        boxShadow: "0 4px 24px rgba(34,197,94,0.3)",
    },
    loadingRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
    },
    spinner: {
        display: "inline-block",
        width: 16,
        height: 16,
        border: "2px solid rgba(255,255,255,0.3)",
        borderTopColor: "#fff",
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
    },
    switchText: {
        textAlign: "center",
        marginTop: 24,
        color: "rgba(255,255,255,0.45)",
        fontSize: 13,
    },
    switchLink: {
        color: "#22c55e",
        fontWeight: 600,
        textDecoration: "none",
    },
};

export default Login;
