import { useState, useCallback } from "react";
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

/* ── helpers ── */
const handleApiError = (err, fallback = "Something went wrong") =>
    err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;

const validateRegisterForm = ({ username, email, password, confirmPassword }) => {
    if (!username.trim()) return "Username is required";
    if (username.trim().length < 3) return "Username must be at least 3 characters";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address";
    if (password.length < 6) return "Password must be at least 6 characters";
    if (password !== confirmPassword) return "Passwords do not match";
    return null;
};

/* ── role definitions ── */
const ROLES = [
    {
        id: "player",
        label: "Player",
        icon: "🏏",
        desc: "Join a team & track your stats",
        color: "#22c55e",
        bg: "rgba(34,197,94,0.08)",
        border: "rgba(34,197,94,0.3)",
    },
    {
        id: "leader",
        label: "Team Leader",
        icon: "👑",
        desc: "Create & manage your team",
        color: "#f59e0b",
        bg: "rgba(245,158,11,0.08)",
        border: "rgba(245,158,11,0.3)",
    },
];

/* ═══════════════════════════════════════
   REGISTER COMPONENT
═══════════════════════════════════════ */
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
    const [showConfirm, setShowConfirm] = useState(false);
    const [focused, setFocused] = useState({});

    /* password strength */
    const getStrength = (pass) => {
        if (!pass) return { score: 0, label: "", color: "transparent" };
        let score = 0;
        if (pass.length >= 6) score++;
        if (pass.length >= 10) score++;
        if (/[A-Z]/.test(pass)) score++;
        if (/[0-9]/.test(pass)) score++;
        if (/[^A-Za-z0-9]/.test(pass)) score++;
        if (score <= 1) return { score, label: "Weak", color: "#ef4444" };
        if (score <= 3) return { score, label: "Fair", color: "#f59e0b" };
        return { score, label: "Strong", color: "#22c55e" };
    };
    const strength = getStrength(formData.password);

    const handleInputChange = useCallback((e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setError("");
    }, []);

    const handleFocus = (name) => setFocused(prev => ({ ...prev, [name]: true }));
    const handleBlur = (name) => setFocused(prev => ({ ...prev, [name]: false }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        const validationError = validateRegisterForm(formData);
        if (validationError) { setError(validationError); return; }
        setLoading(true);
        try {
            const res = await register({
                username: formData.username.trim(),
                email: formData.email.trim(),
                password: formData.password,
                role: formData.role,
            });
            if (res?.success) navigate("/dashboard");
            else setError(res?.error || "Registration failed. Please try again.");
        } catch (err) {
            setError(handleApiError(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.wrapper}>
            {/* Background blobs */}
            <div style={styles.blob1} />
            <div style={styles.blob2} />
            <div style={styles.blob3} />

            <div style={styles.card}>
                {/* Logo */}
                <div style={styles.logoArea}>
                    <div style={styles.logoIcon}>🏏</div>
                    <h1 style={styles.brand}>CricketHub</h1>
                    <p style={styles.tagline}>Team Management Platform</p>
                </div>

                <div style={styles.divider} />

                <h2 style={styles.title}>Create Account</h2>
                <p style={styles.subtitle}>Join the cricket management platform</p>

                {/* Error */}
                {error && (
                    <div style={styles.errorBox}>
                        <span style={{ marginRight: 8 }}>⚠️</span>{error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={styles.form} noValidate>

                    {/* Role Selector Cards */}
                    <div style={styles.fieldGroup}>
                        <label style={styles.label}>Select Your Role</label>
                        <div style={styles.roleGrid}>
                            {ROLES.map(r => (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, role: r.id }))}
                                    style={{
                                        ...styles.roleCard,
                                        background: formData.role === r.id ? r.bg : "rgba(255,255,255,0.03)",
                                        border: `2px solid ${formData.role === r.id ? r.border : "rgba(255,255,255,0.1)"}`,
                                        boxShadow: formData.role === r.id ? `0 0 16px ${r.color}20` : "none",
                                    }}
                                >
                                    <span style={{ fontSize: 26 }}>{r.icon}</span>
                                    <span style={{ ...styles.roleLabel, color: formData.role === r.id ? r.color : "rgba(255,255,255,0.7)" }}>
                                        {r.label}
                                    </span>
                                    <span style={styles.roleDesc}>{r.desc}</span>
                                    {formData.role === r.id && (
                                        <span style={{ ...styles.roleCheck, color: r.color }}>✓</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Username */}
                    <div style={styles.fieldGroup}>
                        <label style={styles.label}>Username</label>
                        <div style={{
                            ...styles.inputWrap,
                            borderColor: focused.username ? "#22c55e" : "rgba(255,255,255,0.15)",
                            boxShadow: focused.username ? "0 0 0 3px rgba(34,197,94,0.2)" : "none"
                        }}>
                            <span style={styles.inputIcon}>👤</span>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleInputChange}
                                onFocus={() => handleFocus("username")}
                                onBlur={() => handleBlur("username")}
                                placeholder="Choose a username"
                                autoComplete="username"
                                required
                                style={styles.input}
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div style={styles.fieldGroup}>
                        <label style={styles.label}>Email Address</label>
                        <div style={{
                            ...styles.inputWrap,
                            borderColor: focused.email ? "#22c55e" : "rgba(255,255,255,0.15)",
                            boxShadow: focused.email ? "0 0 0 3px rgba(34,197,94,0.2)" : "none"
                        }}>
                            <span style={styles.inputIcon}>📧</span>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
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
                                onChange={handleInputChange}
                                onFocus={() => handleFocus("password")}
                                onBlur={() => handleBlur("password")}
                                placeholder="Min. 6 characters"
                                autoComplete="new-password"
                                required
                                style={{ ...styles.input, paddingRight: 48 }}
                            />
                            <button type="button" onClick={() => setShowPassword(p => !p)} style={styles.eyeBtn}>
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                        {/* Strength bar */}
                        {formData.password && (
                            <div style={styles.strengthWrap}>
                                <div style={styles.strengthBars}>
                                    {[1, 2, 3, 4, 5].map(i => (
                                        <div key={i} style={{
                                            ...styles.strengthBar,
                                            background: i <= strength.score ? strength.color : "rgba(255,255,255,0.08)",
                                            transition: "background 0.3s"
                                        }} />
                                    ))}
                                </div>
                                <span style={{ ...styles.strengthLabel, color: strength.color }}>
                                    {strength.label}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Confirm Password */}
                    <div style={styles.fieldGroup}>
                        <label style={styles.label}>Confirm Password</label>
                        <div style={{
                            ...styles.inputWrap,
                            borderColor: focused.confirmPassword
                                ? (formData.confirmPassword && formData.password !== formData.confirmPassword ? "#ef4444" : "#22c55e")
                                : "rgba(255,255,255,0.15)",
                            boxShadow: focused.confirmPassword ? "0 0 0 3px rgba(34,197,94,0.15)" : "none"
                        }}>
                            <span style={styles.inputIcon}>🔐</span>
                            <input
                                type={showConfirm ? "text" : "password"}
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleInputChange}
                                onFocus={() => handleFocus("confirmPassword")}
                                onBlur={() => handleBlur("confirmPassword")}
                                placeholder="Re-enter your password"
                                autoComplete="new-password"
                                required
                                style={{ ...styles.input, paddingRight: 48 }}
                            />
                            <button type="button" onClick={() => setShowConfirm(p => !p)} style={styles.eyeBtn}>
                                {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                        {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                            <span style={{ color: "#fca5a5", fontSize: 12, marginTop: 4 }}>Passwords do not match</span>
                        )}
                        {formData.confirmPassword && formData.password === formData.confirmPassword && (
                            <span style={{ color: "#86efac", fontSize: 12, marginTop: 4 }}>✓ Passwords match</span>
                        )}
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            ...styles.submitBtn,
                            opacity: loading ? 0.7 : 1,
                            cursor: loading ? "not-allowed" : "pointer",
                        }}
                    >
                        {loading ? (
                            <span style={styles.loadingRow}>
                                <span style={styles.spinner} />
                                Creating Account...
                            </span>
                        ) : "Create Account →"}
                    </button>
                </form>

                <p style={styles.switchText}>
                    Already have an account?{" "}
                    <Link to="/login" style={styles.switchLink}>Sign in</Link>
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
                    50% { transform: translate(30px,-20px) scale(1.05); }
                }
                @keyframes blobFloat2 {
                    0%, 100% { transform: translate(0,0) scale(1.05); }
                    50% { transform: translate(-20px,30px) scale(1); }
                }
                @keyframes blobFloat3 {
                    0%, 100% { transform: translate(0,0) scale(1); }
                    50% { transform: translate(20px,20px) scale(1.08); }
                }
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeSlideUp {
                    from { opacity:0; transform:translateY(30px); }
                    to { opacity:1; transform:translateY(0); }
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
        padding: "24px 16px",
    },
    blob1: {
        position: "absolute", top: "-100px", left: "-100px",
        width: 500, height: 500, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(34,197,94,0.15) 0%, transparent 70%)",
        animation: "blobFloat1 8s ease-in-out infinite", pointerEvents: "none",
    },
    blob2: {
        position: "absolute", bottom: "-150px", right: "-100px",
        width: 600, height: 600, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(245,158,11,0.1) 0%, transparent 70%)",
        animation: "blobFloat2 10s ease-in-out infinite", pointerEvents: "none",
    },
    blob3: {
        position: "absolute", top: "50%", left: "60%",
        width: 300, height: 300, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)",
        animation: "blobFloat3 7s ease-in-out infinite", pointerEvents: "none",
    },
    card: {
        width: "100%",
        maxWidth: 460,
        background: "rgba(255,255,255,0.04)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 24,
        padding: "36px 32px",
        boxShadow: "0 32px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)",
        animation: "fadeSlideUp 0.6s ease both",
        position: "relative",
        zIndex: 1,
    },
    logoArea: { textAlign: "center", marginBottom: 16 },
    logoIcon: { fontSize: 40, marginBottom: 6 },
    brand: {
        fontSize: 24, fontWeight: 800,
        background: "linear-gradient(135deg, #22c55e, #06b6d4)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        letterSpacing: "-0.5px",
    },
    tagline: { color: "rgba(255,255,255,0.4)", fontSize: 11, marginTop: 3, letterSpacing: 1, textTransform: "uppercase" },
    divider: { height: 1, background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)", margin: "16px 0" },
    title: { fontSize: 22, fontWeight: 700, color: "#fff", textAlign: "center", marginBottom: 4 },
    subtitle: { color: "rgba(255,255,255,0.45)", fontSize: 13, textAlign: "center", marginBottom: 24 },
    errorBox: {
        background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)",
        borderRadius: 10, padding: "10px 14px", color: "#fca5a5", fontSize: 13,
        marginBottom: 20, display: "flex", alignItems: "center",
    },
    form: { display: "flex", flexDirection: "column", gap: 16 },
    fieldGroup: { display: "flex", flexDirection: "column", gap: 6 },
    label: { fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.7)", letterSpacing: "0.3px" },
    roleGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
    roleCard: {
        position: "relative",
        display: "flex", flexDirection: "column", alignItems: "center",
        gap: 4, padding: "14px 10px",
        borderRadius: 14, cursor: "pointer",
        transition: "all 0.25s",
        fontFamily: "'Inter', sans-serif",
    },
    roleLabel: { fontWeight: 700, fontSize: 13 },
    roleDesc: { color: "rgba(255,255,255,0.35)", fontSize: 10, textAlign: "center", lineHeight: 1.4 },
    roleCheck: { position: "absolute", top: 8, right: 10, fontSize: 13, fontWeight: 700 },
    inputWrap: {
        display: "flex", alignItems: "center",
        background: "rgba(255,255,255,0.05)",
        border: "1.5px solid rgba(255,255,255,0.15)",
        borderRadius: 12, transition: "border-color 0.2s, box-shadow 0.2s", overflow: "hidden",
    },
    inputIcon: { padding: "0 12px", fontSize: 15, flexShrink: 0 },
    input: {
        flex: 1, background: "transparent", border: "none", outline: "none",
        color: "#fff", fontSize: 14, padding: "12px 12px 12px 0",
        fontFamily: "'Inter', sans-serif", width: "100%",
    },
    eyeBtn: {
        background: "none", border: "none", cursor: "pointer",
        color: "rgba(255,255,255,0.4)", padding: "0 14px",
        display: "flex", alignItems: "center", transition: "color 0.2s", flexShrink: 0,
    },
    strengthWrap: { display: "flex", alignItems: "center", gap: 8, marginTop: 6 },
    strengthBars: { display: "flex", gap: 4, flex: 1 },
    strengthBar: { height: 4, flex: 1, borderRadius: 4 },
    strengthLabel: { fontSize: 12, fontWeight: 600, flexShrink: 0 },
    submitBtn: {
        width: "100%", padding: "13px",
        background: "linear-gradient(135deg, #16a34a, #22c55e)",
        border: "none", borderRadius: 12, color: "#fff",
        fontSize: 15, fontWeight: 700, cursor: "pointer",
        transition: "opacity 0.2s, transform 0.2s", marginTop: 4,
        fontFamily: "'Inter', sans-serif",
        boxShadow: "0 4px 24px rgba(34,197,94,0.3)",
        letterSpacing: "0.3px",
    },
    loadingRow: { display: "flex", alignItems: "center", justifyContent: "center", gap: 10 },
    spinner: {
        display: "inline-block", width: 16, height: 16,
        border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff",
        borderRadius: "50%", animation: "spin 0.7s linear infinite",
    },
    switchText: { textAlign: "center", marginTop: 20, color: "rgba(255,255,255,0.45)", fontSize: 13 },
    switchLink: { color: "#22c55e", fontWeight: 600, textDecoration: "none" },
};

export default Register;
