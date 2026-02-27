import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

/* ─────────────────────────────────────────
   HELPERS
───────────────────────────────────────── */
const handleApiError = (err, fallback = "Something went wrong") =>
    err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;

/* ─────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────── */
const Teams = () => {
    const { user, refreshUser } = useAuth();

    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionId, setActionId] = useState(null);
    const [leaderHasTeam, setLeaderHasTeam] = useState(false); // server-authoritative

    /* ── Create Team Modal State ── */
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createForm, setCreateForm] = useState({ name: "", description: "" });
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState("");

    /* ── fetch all teams ── */
    const fetchTeams = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await api.get("/teams");
            setTeams(res.data.data || []);
        } catch (err) {
            setError(handleApiError(err, "Failed to load teams"));
        } finally {
            setLoading(false);
        }
    }, []);

    /* ── check if leader already has a team (server-authoritative) ── */
    const checkLeaderTeam = useCallback(async () => {
        if (user?.role !== "leader") return;
        try {
            await api.get("/teams/my-team");
            setLeaderHasTeam(true);
        } catch (err) {
            // 404 = genuinely no team
            setLeaderHasTeam(err?.response?.status !== 404);
        }
    }, [user?.role]);

    useEffect(() => {
        fetchTeams();
        checkLeaderTeam();
    }, [fetchTeams, checkLeaderTeam]);

    /* ── permission helpers ── */
    const canJoin = useMemo(() =>
        user?.role === "player" && !user?.team,
        [user?.role, user?.team]
    );
    const canLeave = useMemo(() =>
        user?.role === "player" && !!user?.team,
        [user?.role, user?.team]
    );
    const canDelete = useMemo(() =>
        user?.role === "admin" || user?.role === "leader",
        [user?.role]
    );
    const canCreate = useMemo(() =>
        user?.role === "leader",
        [user?.role]
    );

    // leaderHasTeam is now set via checkLeaderTeam() from server — no more stale user.team

    /* ── CREATE TEAM ── */
    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        if (!createForm.name.trim()) { setCreateError("Team name is required"); return; }
        if (createForm.name.trim().length < 3) { setCreateError("Team name must be at least 3 characters"); return; }

        setCreating(true);
        setCreateError("");
        try {
            const { data } = await api.post("/teams", {
                name: createForm.name.trim(),
                description: createForm.description.trim() || undefined,
            });
            toast.success(`🏏 Team "${data.data.name}" created successfully!`);
            setShowCreateModal(false);
            setCreateForm({ name: "", description: "" });
            setLeaderHasTeam(true); // immediately hide create button
            // Refresh user (now has team) and team list
            await refreshUser();
            await fetchTeams();
        } catch (err) {
            setCreateError(handleApiError(err, "Failed to create team"));
        } finally {
            setCreating(false);
        }
    };

    const closeModal = () => {
        if (creating) return;
        setShowCreateModal(false);
        setCreateForm({ name: "", description: "" });
        setCreateError("");
    };

    /* ── JOIN ── */
    const handleJoin = useCallback(async (teamId) => {
        try {
            setActionId(teamId);
            await api.post(`/teams/${teamId}/join`);
            toast.success("Join request sent! Wait for leader approval 🏏");
            setTeams(prev =>
                prev.map(t => t._id === teamId ? { ...t, requested: true } : t)
            );
        } catch (err) {
            toast.error(handleApiError(err, "Failed to send join request"));
        } finally {
            setActionId(null);
        }
    }, []);

    /* ── LEAVE ── */
    const handleLeave = useCallback(async (teamId) => {
        if (!window.confirm("Are you sure you want to leave this team?")) return;
        try {
            setActionId(teamId);
            await api.post(`/teams/${teamId}/leave`);
            toast.success("You have left the team");
            await refreshUser();
            await fetchTeams();
        } catch (err) {
            toast.error(handleApiError(err, "Failed to leave team"));
        } finally {
            setActionId(null);
        }
    }, [refreshUser, fetchTeams]);

    /* ── DELETE ── */
    const handleDelete = useCallback(async (team) => {
        const isOwner = user?.role === "leader" &&
            (team.leader?._id === user?._id || team.leader?.toString() === user?._id?.toString());

        if (user?.role === "leader" && !isOwner) {
            toast.error("You can only delete your own team");
            return;
        }
        if (!window.confirm(`⚠️ Delete team "${team.name}"? All members will be removed. This cannot be undone.`)) return;

        try {
            setActionId(`delete-${team._id}`);
            await api.delete(`/teams/${team._id}`);
            toast.success(`Team "${team.name}" deleted`);
            setTeams(prev => prev.filter(t => t._id !== team._id));
            await refreshUser();
        } catch (err) {
            toast.error(handleApiError(err, "Failed to delete team"));
        } finally {
            setActionId(null);
        }
    }, [user, refreshUser]);

    /* ── LOADING ── */
    if (loading) {
        return (
            <Layout>
                <div style={styles.loadingWrap}>
                    <div style={styles.spinner} />
                    <p style={styles.loadingText}>Loading teams...</p>
                </div>
            </Layout>
        );
    }

    /* ── UI ── */
    return (
        <Layout>
            {/* HEADER */}
            <div style={styles.headerRow}>
                <div>
                    <h1 style={styles.pageTitle}>Teams 🏏</h1>
                    {user?.role === "player" && (
                        <p style={styles.pageSubtitle}>
                            {user.team
                                ? "⚠️ You're already in a team. Leave it first to join another."
                                : "Browse teams and send a join request."}
                        </p>
                    )}
                    {user?.role === "leader" && (
                        <p style={styles.pageSubtitle}>
                            {leaderHasTeam
                                ? "You already manage a team. Delete it first to create a new one."
                                : "Create your team or browse existing teams."}
                        </p>
                    )}
                    {user?.role === "admin" && (
                        <p style={styles.pageSubtitle}>Admin view — manage all teams.</p>
                    )}
                </div>

                <div style={styles.headerActions}>
                    {/* CREATE TEAM BUTTON — leaders only */}
                    {canCreate && !leaderHasTeam && (
                        <button
                            onClick={() => setShowCreateModal(true)}
                            style={styles.createBtn}
                        >
                            + Create Team
                        </button>
                    )}
                    {canCreate && leaderHasTeam && (
                        <div style={styles.alreadyHasTeamBadge}>✅ Your team is listed below</div>
                    )}
                    <button onClick={fetchTeams} style={styles.refreshBtn}>🔄 Refresh</button>
                </div>
            </div>

            {/* ERROR */}
            {error && <div style={styles.errorBox}>⚠️ {error}</div>}

            {/* STATS BAR */}
            {teams.length > 0 && (
                <div style={styles.statsBar}>
                    <span style={styles.statItem}><span style={styles.statNum}>{teams.length}</span> Teams</span>
                    <span style={styles.statItem}>
                        <span style={styles.statNum}>
                            {teams.reduce((s, t) => s + (t.members?.length || 0), 0)}
                        </span> Players
                    </span>
                    <span style={styles.statItem}>
                        <span style={styles.statNum}>
                            {teams.filter(t => (t.members?.length || 0) < 11).length}
                        </span> Open
                    </span>
                </div>
            )}

            {/* TEAM GRID */}
            {teams.length > 0 ? (
                <div style={styles.grid}>
                    {teams.map(team => (
                        <TeamCard
                            key={team._id}
                            team={team}
                            user={user}
                            canJoin={canJoin}
                            canLeave={canLeave}
                            canDelete={canDelete}
                            actionId={actionId}
                            onJoin={handleJoin}
                            onLeave={handleLeave}
                            onDelete={handleDelete}
                        />
                    ))}
                </div>
            ) : (
                <div style={styles.emptyState}>
                    <div style={styles.emptyIcon}>🏟️</div>
                    <h3 style={styles.emptyTitle}>No teams yet</h3>
                    {canCreate
                        ? <p style={styles.emptyText}>Be the first! Click <strong>"+ Create Team"</strong> to get started.</p>
                        : <p style={styles.emptyText}>Leaders can create teams from this page.</p>
                    }
                </div>
            )}

            {/* ════════════════════════════════════
                CREATE TEAM MODAL (Leaders only)
            ════════════════════════════════════ */}
            {showCreateModal && (
                <>
                    {/* Backdrop */}
                    <div style={styles.backdrop} onClick={closeModal} />

                    {/* Modal */}
                    <div style={styles.modal}>
                        {/* Modal Header */}
                        <div style={styles.modalHeader}>
                            <div>
                                <h2 style={styles.modalTitle}>🏏 Create New Team</h2>
                                <p style={styles.modalSubtitle}>You'll be automatically set as the team leader</p>
                            </div>
                            <button onClick={closeModal} style={styles.closeBtn} disabled={creating}>✕</button>
                        </div>

                        <div style={styles.modalDivider} />

                        {/* Create Error */}
                        {createError && (
                            <div style={styles.modalError}>⚠️ {createError}</div>
                        )}

                        {/* Form */}
                        <form onSubmit={handleCreateSubmit} style={styles.modalForm} noValidate>

                            {/* Team Name */}
                            <div style={styles.fieldGroup}>
                                <label style={styles.fieldLabel}>
                                    Team Name <span style={{ color: "#ef4444" }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.name}
                                    onChange={e => {
                                        setCreateForm(prev => ({ ...prev, name: e.target.value }));
                                        setCreateError("");
                                    }}
                                    placeholder="e.g., Royal Strikers"
                                    maxLength={40}
                                    required
                                    autoFocus
                                    style={styles.modalInput}
                                />
                                <span style={styles.charCount}>{createForm.name.length}/40</span>
                            </div>

                            {/* Description */}
                            <div style={styles.fieldGroup}>
                                <label style={styles.fieldLabel}>Description <span style={{ color: "#9ca3af", fontWeight: 400 }}>(optional)</span></label>
                                <textarea
                                    value={createForm.description}
                                    onChange={e => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                                    placeholder="A brief description of your team..."
                                    maxLength={200}
                                    rows={3}
                                    style={styles.modalTextarea}
                                />
                                <span style={styles.charCount}>{createForm.description.length}/200</span>
                            </div>

                            {/* Info box */}
                            <div style={styles.infoBox}>
                                <span style={styles.infoIcon}>ℹ️</span>
                                <span>Your team will support up to <strong>11 players</strong>. You can manage members from your Leader Dashboard.</span>
                            </div>

                            {/* Actions */}
                            <div style={styles.modalFooter}>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={creating}
                                    style={styles.cancelBtn}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={creating || !createForm.name.trim()}
                                    style={{
                                        ...styles.submitBtn,
                                        opacity: creating || !createForm.name.trim() ? 0.6 : 1,
                                        cursor: creating || !createForm.name.trim() ? "not-allowed" : "pointer",
                                    }}
                                >
                                    {creating ? (
                                        <span style={styles.loadingRow}>
                                            <span style={styles.btnSpinner} />
                                            Creating...
                                        </span>
                                    ) : "Create Team →"}
                                </button>
                            </div>
                        </form>
                    </div>
                </>
            )}

            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
                @keyframes modalIn { from { opacity:0; transform:translate(-50%,-48%) scale(0.96); } to { opacity:1; transform:translate(-50%,-50%) scale(1); } }
                input:focus, textarea:focus { outline: none !important; border-color: #22c55e !important; box-shadow: 0 0 0 3px rgba(34,197,94,0.15) !important; }
            `}</style>
        </Layout>
    );
};

/* ─────────────────────────────────────────
   TEAM CARD
───────────────────────────────────────── */
const TeamCard = ({ team, user, canJoin, canLeave, canDelete, actionId, onJoin, onLeave, onDelete }) => {
    const isMyTeam = user?.team &&
        (user.team === team._id ||
            user.team?._id === team._id ||
            user.team?.toString() === team._id?.toString());

    const isMyOwnTeam = user?.role === "leader" &&
        (team.leader?._id === user?._id ||
            team.leader?._id?.toString() === user?._id?.toString() ||
            team.leader?.toString() === user?._id?.toString());

    const showDeleteBtn = user?.role === "admin" || isMyOwnTeam;
    const isBusy = actionId === team._id;
    const isDeleting = actionId === `delete-${team._id}`;
    const memberPct = Math.round(((team.members?.length || 0) / 11) * 100);
    const isFull = team.members?.length >= 11;

    return (
        <div style={{
            ...styles.card,
            borderColor: isMyTeam ? "#3b82f6" : isMyOwnTeam ? "#22c55e" : "#e5e7eb",
            animation: "fadeUp 0.35s ease both",
        }}>
            {/* TOP ROW */}
            <div style={styles.cardTopRow}>
                {isMyTeam && <span style={styles.myTeamBadge}>✅ Your Team</span>}
                {isMyOwnTeam && !isMyTeam && <span style={styles.myTeamBadge}>👑 Your Team</span>}
                {isFull && !isMyTeam && !isMyOwnTeam && <span style={styles.fullBadge}>🔒 Full</span>}
                <div style={{ flex: 1 }} />

                {showDeleteBtn && (
                    <button
                        disabled={isDeleting}
                        onClick={() => onDelete(team)}
                        style={{ ...styles.deleteBtn, opacity: isDeleting ? 0.5 : 1, cursor: isDeleting ? "not-allowed" : "pointer" }}
                        title="Delete this team"
                    >
                        {isDeleting ? "Deleting..." : "🗑️ Delete"}
                    </button>
                )}
            </div>

            <h3 style={styles.teamName}>{team.name}</h3>
            {team.description && <p style={styles.teamDesc}>{team.description}</p>}
            <p style={styles.leaderLine}>👑 Leader: <strong>{team.leader?.username || "Unknown"}</strong></p>

            {/* PROGRESS */}
            <div style={styles.progressRow}>
                <div style={styles.progressTrack}>
                    <div style={{
                        ...styles.progressFill,
                        width: `${memberPct}%`,
                        background: isFull ? "#ef4444" : memberPct >= 70 ? "#f59e0b" : "#22c55e",
                    }} />
                </div>
                <span style={styles.memberCount}>{team.members?.length || 0} / 11</span>
            </div>

            {/* ACTIONS */}
            <div style={styles.actions}>
                {canJoin && (
                    <button
                        disabled={isBusy || team.requested || isFull}
                        onClick={() => onJoin(team._id)}
                        style={{
                            ...styles.joinBtn,
                            opacity: isBusy || team.requested || isFull ? 0.6 : 1,
                            cursor: isBusy || team.requested || isFull ? "not-allowed" : "pointer",
                            background: team.requested ? "#9ca3af" : isFull ? "#6b7280" : "linear-gradient(135deg,#4f46e5,#6366f1)",
                        }}
                    >
                        {isBusy ? "Sending..." : team.requested ? "✓ Request Sent" : isFull ? "Team Full" : "Request to Join"}
                    </button>
                )}

                {canLeave && isMyTeam && (
                    <button
                        disabled={isBusy}
                        onClick={() => onLeave(team._id)}
                        style={{ ...styles.leaveBtn, opacity: isBusy ? 0.5 : 1, cursor: isBusy ? "not-allowed" : "pointer" }}
                    >
                        {isBusy ? "Leaving..." : "Leave Team"}
                    </button>
                )}

                {user?.role === "player" && user.team && !isMyTeam && (
                    <div style={styles.restrictedMsg}>🔒 Leave your current team to join this one</div>
                )}

                {user?.role === "leader" && !isMyOwnTeam && (
                    <div style={styles.leaderViewMsg}>Managed by another leader</div>
                )}
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────
   STYLES
───────────────────────────────────────── */
const styles = {
    loadingWrap: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300, gap: 16 },
    spinner: { width: 36, height: 36, border: "3px solid rgba(79,70,229,0.2)", borderTopColor: "#4f46e5", borderRadius: "50%", animation: "spin 0.8s linear infinite" },
    loadingText: { color: "#6b7280", fontSize: 15 },
    headerRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 12 },
    pageTitle: { fontSize: 28, fontWeight: 800, color: "#111827", margin: 0 },
    pageSubtitle: { fontSize: 13, color: "#6b7280", marginTop: 6, maxWidth: 480 },
    headerActions: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
    createBtn: {
        background: "linear-gradient(135deg,#16a34a,#22c55e)",
        border: "none", borderRadius: 10, color: "#fff",
        padding: "10px 20px", cursor: "pointer",
        fontSize: 14, fontWeight: 700,
        fontFamily: "inherit",
        boxShadow: "0 2px 12px rgba(34,197,94,0.35)",
        transition: "opacity 0.2s, transform 0.15s",
        whiteSpace: "nowrap",
    },
    alreadyHasTeamBadge: {
        background: "#f0fdf4", border: "1px solid #86efac",
        borderRadius: 10, padding: "8px 14px",
        fontSize: 13, color: "#15803d", fontWeight: 600,
    },
    refreshBtn: { background: "#f3f4f6", border: "1px solid #e5e7eb", borderRadius: 10, padding: "10px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#374151", fontFamily: "inherit" },
    errorBox: { background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: "12px 16px", color: "#dc2626", fontSize: 14, marginBottom: 20 },
    statsBar: { display: "flex", gap: 24, background: "#f9fafb", borderRadius: 12, padding: "12px 20px", marginBottom: 24, border: "1px solid #e5e7eb", flexWrap: "wrap" },
    statItem: { fontSize: 14, color: "#6b7280", display: "flex", alignItems: "center", gap: 6 },
    statNum: { fontWeight: 800, fontSize: 20, color: "#111827" },
    grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 },
    emptyState: { textAlign: "center", padding: "60px 20px" },
    emptyIcon: { fontSize: 56, marginBottom: 12 },
    emptyTitle: { fontSize: 20, fontWeight: 700, color: "#374151", margin: "0 0 8px" },
    emptyText: { color: "#9ca3af", fontSize: 14 },
    /* card */
    card: { background: "#fff", borderRadius: 16, border: "2px solid", padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", gap: 10 },
    cardTopRow: { display: "flex", alignItems: "center", gap: 8, minHeight: 28 },
    myTeamBadge: { fontSize: 11, fontWeight: 700, background: "#dbeafe", color: "#1d4ed8", borderRadius: 20, padding: "2px 10px" },
    fullBadge: { fontSize: 11, fontWeight: 700, background: "#fee2e2", color: "#dc2626", borderRadius: 20, padding: "2px 10px" },
    deleteBtn: { background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", borderRadius: 8, padding: "4px 12px", fontSize: 12, fontWeight: 700, fontFamily: "inherit", whiteSpace: "nowrap" },
    teamName: { fontSize: 18, fontWeight: 800, color: "#111827", margin: 0 },
    teamDesc: { fontSize: 13, color: "#6b7280", margin: 0, lineHeight: 1.5 },
    leaderLine: { fontSize: 13, color: "#6b7280", margin: 0 },
    progressRow: { display: "flex", alignItems: "center", gap: 10 },
    progressTrack: { flex: 1, height: 6, background: "#f3f4f6", borderRadius: 4, overflow: "hidden" },
    progressFill: { height: "100%", borderRadius: 4, transition: "width 0.4s ease" },
    memberCount: { fontSize: 12, color: "#6b7280", whiteSpace: "nowrap", fontWeight: 600 },
    actions: { display: "flex", flexDirection: "column", gap: 8, marginTop: 4 },
    joinBtn: { width: "100%", padding: "10px", border: "none", borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 700, fontFamily: "inherit", transition: "opacity 0.2s" },
    leaveBtn: { width: "100%", padding: "10px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, color: "#dc2626", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer" },
    restrictedMsg: { background: "#fef9c3", border: "1px solid #fde68a", borderRadius: 10, padding: "9px 12px", fontSize: 12, color: "#92400e", textAlign: "center" },
    leaderViewMsg: { fontSize: 12, color: "#9ca3af", textAlign: "center", fontStyle: "italic", padding: "4px 0" },

    /* modal */
    backdrop: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 999, backdropFilter: "blur(2px)" },
    modal: {
        position: "fixed", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        zIndex: 1000, width: "min(480px, calc(100vw - 32px))",
        background: "#fff", borderRadius: 20,
        boxShadow: "0 24px 64px rgba(0,0,0,0.25)",
        padding: "28px 28px 24px",
        animation: "modalIn 0.25s ease both",
    },
    modalHeader: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
    modalTitle: { fontSize: 20, fontWeight: 800, color: "#111827", margin: 0 },
    modalSubtitle: { fontSize: 13, color: "#6b7280", marginTop: 4 },
    closeBtn: { background: "#f3f4f6", border: "none", borderRadius: 8, width: 32, height: 32, cursor: "pointer", fontSize: 16, color: "#6b7280", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontFamily: "inherit" },
    modalDivider: { height: 1, background: "#e5e7eb", margin: "20px 0" },
    modalError: { background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "10px 14px", color: "#dc2626", fontSize: 13, marginBottom: 16 },
    modalForm: { display: "flex", flexDirection: "column", gap: 16 },
    fieldGroup: { display: "flex", flexDirection: "column", gap: 6, position: "relative" },
    fieldLabel: { fontSize: 13, fontWeight: 600, color: "#374151" },
    modalInput: { border: "1.5px solid #d1d5db", borderRadius: 10, padding: "11px 14px", fontSize: 14, color: "#111827", fontFamily: "inherit", transition: "border-color 0.2s, box-shadow 0.2s" },
    modalTextarea: { border: "1.5px solid #d1d5db", borderRadius: 10, padding: "11px 14px", fontSize: 14, color: "#111827", fontFamily: "inherit", resize: "vertical", transition: "border-color 0.2s, box-shadow 0.2s", lineHeight: 1.5 },
    charCount: { fontSize: 11, color: "#9ca3af", textAlign: "right" },
    infoBox: { display: "flex", gap: 10, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "#15803d", lineHeight: 1.5 },
    infoIcon: { fontSize: 16, flexShrink: 0 },
    modalFooter: { display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 4 },
    cancelBtn: { background: "#f3f4f6", border: "1px solid #e5e7eb", borderRadius: 10, padding: "10px 20px", cursor: "pointer", fontSize: 14, fontWeight: 600, color: "#374151", fontFamily: "inherit" },
    submitBtn: { background: "linear-gradient(135deg,#16a34a,#22c55e)", border: "none", borderRadius: 10, padding: "10px 24px", color: "#fff", fontSize: 14, fontWeight: 700, fontFamily: "inherit", boxShadow: "0 2px 12px rgba(34,197,94,0.3)", transition: "opacity 0.2s" },
    loadingRow: { display: "flex", alignItems: "center", gap: 8 },
    btnSpinner: { width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" },
};

export default Teams;
