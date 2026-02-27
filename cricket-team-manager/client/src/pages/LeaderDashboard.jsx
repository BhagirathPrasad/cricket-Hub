import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

/* ═══════════════════════════════════════════════════════
   LEADER DASHBOARD
   - Fetches the leader's team via GET /api/teams/my-team
   - Does NOT rely on user.team (which can be stale in JWT)
════════════════════════════════════════════════════════ */

const LeaderDashboard = () => {
    const { user, refreshUser } = useAuth();

    /* ── state ── */
    const [team, setTeam] = useState(null);
    const [teamName, setTeamName] = useState("");
    const [loading, setLoading] = useState(true);
    const [creatingTeam, setCreatingTeam] = useState(false);
    const [actionId, setActionId] = useState(null);
    const [error, setError] = useState("");

    /* ══════════════════════════════════════
       FETCH TEAM — by leader ID (reliable)
    ══════════════════════════════════════ */
    const fetchTeam = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            // Use the dedicated endpoint — finds team where leader === me
            const { data } = await api.get("/teams/my-team");
            setTeam(data.data);
        } catch (err) {
            if (err?.response?.status === 404) {
                // 404 = leader genuinely has no team yet
                setTeam(null);
            } else {
                const msg = err?.response?.data?.message || "Failed to load your team";
                setError(msg);
                toast.error(msg);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTeam();
    }, [fetchTeam]);

    /* ══════════════════════════════════════
       CREATE TEAM
    ══════════════════════════════════════ */
    const handleCreateTeam = async (e) => {
        e.preventDefault();
        if (!teamName.trim()) return;

        setCreatingTeam(true);
        setError("");
        try {
            const { data } = await api.post("/teams", { name: teamName.trim() });
            setTeam(data.data);
            setTeamName("");
            toast.success("Team created successfully! 🏏");
            // Refresh user so user.team updates in context
            await refreshUser();
        } catch (err) {
            const msg = err?.response?.data?.message || "Failed to create team";
            setError(msg);
            toast.error(msg);
        } finally {
            setCreatingTeam(false);
        }
    };

    /* ══════════════════════════════════════
       APPROVE / REJECT JOIN REQUEST
    ══════════════════════════════════════ */
    const handleApproveRequest = useCallback(async (userId) => {
        if (!team?._id) return;
        setActionId(userId);
        try {
            await api.put(`/teams/${team._id}/approve`, { userId });
            toast.success("Player approved! ✅");
            // Optimistic: remove from requests, re-fetch for fresh member list
            await fetchTeam();
        } catch (err) {
            toast.error(err?.response?.data?.message || "Failed to approve request");
        } finally {
            setActionId(null);
        }
    }, [team?._id, fetchTeam]);

    const handleRejectRequest = useCallback(async (userId) => {
        if (!team?._id) return;
        setActionId(userId);
        try {
            await api.put(`/teams/${team._id}/reject`, { userId });
            toast.info("Request rejected");
            setTeam(prev => ({
                ...prev,
                joinRequests: prev.joinRequests.filter(r => r._id !== userId),
            }));
        } catch (err) {
            toast.error(err?.response?.data?.message || "Failed to reject request");
        } finally {
            setActionId(null);
        }
    }, [team?._id]);

    /* ══════════════════════════════════════
       REMOVE MEMBER
    ══════════════════════════════════════ */
    const handleRemoveMember = useCallback(async (member) => {
        if (!window.confirm(`Remove ${member.username} from the team?`)) return;
        setActionId(member._id);
        try {
            await api.put(`/teams/${team._id}/remove`, { userId: member._id });
            toast.success(`${member.username} removed`);
            setTeam(prev => ({
                ...prev,
                members: prev.members.filter(m => m._id !== member._id),
            }));
        } catch (err) {
            toast.error(err?.response?.data?.message || "Failed to remove member");
        } finally {
            setActionId(null);
        }
    }, [team?._id]);

    /* ── derived ── */
    const teamStats = useMemo(() => {
        if (!team) return null;
        const memberCount = team.members?.length || 0;
        const maxMembers = 11;
        return { memberCount, slotsLeft: maxMembers - memberCount };
    }, [team]);

    /* ══════════════════════════════════════
       RENDER
    ══════════════════════════════════════ */

    if (loading) {
        return (
            <Layout>
                <div style={styles.loadingWrap}>
                    <div style={styles.spinWrap}>
                        <div style={styles.spinner} />
                        <p style={styles.loadingText}>Loading your team...</p>
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div style={styles.page}>

                {/* ── Header ── */}
                <div style={styles.header}>
                    <div>
                        <h1 style={styles.pageTitle}>Leader Dashboard 🏏</h1>
                        <p style={styles.pageSubtitle}>
                            Welcome back, <strong>{user?.username}</strong>
                        </p>
                    </div>
                    {team && (
                        <button
                            onClick={fetchTeam}
                            style={styles.refreshBtn}
                            title="Refresh team data"
                        >
                            🔄 Refresh
                        </button>
                    )}
                </div>

                {/* ── Error Banner ── */}
                {error && (
                    <div style={styles.errorBox}>
                        ⚠️ {error}
                    </div>
                )}

                {/* ══════════════════════════════════════
                    NO TEAM: Create Team Form
                ══════════════════════════════════════ */}
                {!team ? (
                    <div style={styles.card}>
                        <h2 style={styles.cardTitle}>🏟️ Create Your Team</h2>
                        <p style={styles.cardSubtitle}>
                            You don't have a team yet. Create one to start managing players.
                        </p>
                        <form onSubmit={handleCreateTeam} style={styles.createForm}>
                            <input
                                value={teamName}
                                onChange={e => setTeamName(e.target.value)}
                                placeholder="Enter team name (e.g., Royal Strikers)"
                                style={styles.input}
                                required
                                maxLength={40}
                            />
                            <button
                                type="submit"
                                disabled={creatingTeam || !teamName.trim()}
                                style={{
                                    ...styles.createBtn,
                                    opacity: creatingTeam || !teamName.trim() ? 0.6 : 1,
                                    cursor: creatingTeam || !teamName.trim() ? "not-allowed" : "pointer",
                                }}
                            >
                                {creatingTeam ? "Creating..." : "Create Team →"}
                            </button>
                        </form>
                    </div>
                ) : (
                    <>
                        {/* ══════════════════════════════════════
                            TEAM OVERVIEW CARD
                        ══════════════════════════════════════ */}
                        <div style={styles.card}>
                            <div style={styles.teamHeader}>
                                <div>
                                    <h2 style={styles.teamName}>{team.name}</h2>
                                    <p style={styles.teamMeta}>
                                        Managed by <strong>{user?.username}</strong>
                                    </p>
                                </div>
                                <div style={styles.statsBadge}>
                                    <span style={styles.statNum}>{teamStats.memberCount}</span>
                                    <span style={styles.statLabel}>/ 11 Members</span>
                                </div>
                            </div>

                            {/* Slots progress bar */}
                            <div style={styles.progressWrap}>
                                <div style={styles.progressBar}>
                                    <div
                                        style={{
                                            ...styles.progressFill,
                                            width: `${(teamStats.memberCount / 11) * 100}%`,
                                            background: teamStats.memberCount >= 11
                                                ? "#ef4444"
                                                : teamStats.memberCount >= 8
                                                    ? "#f59e0b"
                                                    : "#22c55e",
                                        }}
                                    />
                                </div>
                                <span style={styles.progressLabel}>
                                    {teamStats.slotsLeft > 0
                                        ? `${teamStats.slotsLeft} slot${teamStats.slotsLeft !== 1 ? "s" : ""} available`
                                        : "Team is full"}
                                </span>
                            </div>

                            {/* Members list */}
                            <h3 style={styles.sectionTitle}>👥 Team Members</h3>
                            {team.members?.length === 0 ? (
                                <p style={styles.emptyText}>No members yet. Approve join requests below.</p>
                            ) : (
                                <ul style={styles.memberList}>
                                    {team.members.map(member => (
                                        <li key={member._id} style={styles.memberRow}>
                                            <div style={styles.memberInfo}>
                                                <div style={styles.memberAvatar}>
                                                    {member.username?.[0]?.toUpperCase()}
                                                </div>
                                                <div>
                                                    <span style={styles.memberName}>{member.username}</span>
                                                    <span style={styles.memberEmail}>{member.email}</span>
                                                </div>
                                            </div>
                                            {member._id !== user?._id && (
                                                <button
                                                    disabled={actionId === member._id}
                                                    onClick={() => handleRemoveMember(member)}
                                                    style={{
                                                        ...styles.removeBtn,
                                                        opacity: actionId === member._id ? 0.5 : 1,
                                                    }}
                                                >
                                                    {actionId === member._id ? "Removing..." : "Remove"}
                                                </button>
                                            )}
                                            {member._id === user?._id && (
                                                <span style={styles.youBadge}>👑 You</span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* ══════════════════════════════════════
                            JOIN REQUESTS CARD
                        ══════════════════════════════════════ */}
                        <div style={styles.card}>
                            <div style={styles.requestsHeader}>
                                <h3 style={styles.sectionTitle}>📥 Pending Join Requests</h3>
                                {team.joinRequests?.length > 0 && (
                                    <span style={styles.badgeCount}>{team.joinRequests.length}</span>
                                )}
                            </div>

                            {!team.joinRequests?.length ? (
                                <p style={styles.emptyText}>No pending join requests.</p>
                            ) : (
                                <ul style={styles.requestList}>
                                    {team.joinRequests.map(req => (
                                        <li key={req._id} style={styles.requestRow}>
                                            <div style={styles.memberInfo}>
                                                <div style={{ ...styles.memberAvatar, background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
                                                    {req.username?.[0]?.toUpperCase()}
                                                </div>
                                                <div>
                                                    <span style={styles.memberName}>{req.username}</span>
                                                    <span style={styles.memberEmail}>{req.email}</span>
                                                </div>
                                            </div>
                                            <div style={styles.actionBtns}>
                                                <button
                                                    disabled={actionId === req._id}
                                                    onClick={() => handleApproveRequest(req._id)}
                                                    style={{
                                                        ...styles.approveBtn,
                                                        opacity: actionId === req._id ? 0.5 : 1,
                                                    }}
                                                >
                                                    {actionId === req._id ? "..." : "✓ Approve"}
                                                </button>
                                                <button
                                                    disabled={actionId === req._id}
                                                    onClick={() => handleRejectRequest(req._id)}
                                                    style={{
                                                        ...styles.rejectBtn,
                                                        opacity: actionId === req._id ? 0.5 : 1,
                                                    }}
                                                >
                                                    ✕ Reject
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </>
                )}
            </div>

            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                input:focus { outline: none; border-color: #22c55e !important; box-shadow: 0 0 0 3px rgba(34,197,94,0.15); }
            `}</style>
        </Layout>
    );
};

/* ── styles ── */
const styles = {
    page: { maxWidth: 800, margin: "0 auto", padding: "24px 16px", fontFamily: "'Inter',sans-serif" },
    loadingWrap: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" },
    spinWrap: { display: "flex", flexDirection: "column", alignItems: "center", gap: 16 },
    spinner: {
        width: 40, height: 40,
        border: "3px solid rgba(34,197,94,0.2)",
        borderTopColor: "#22c55e",
        borderRadius: "50%",
        animation: "spin 0.8s linear infinite",
    },
    loadingText: { color: "#6b7280", fontSize: 15 },
    header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 },
    pageTitle: { fontSize: 28, fontWeight: 800, color: "#111827", margin: 0 },
    pageSubtitle: { fontSize: 14, color: "#6b7280", marginTop: 4 },
    refreshBtn: {
        background: "#f3f4f6", border: "1px solid #e5e7eb", borderRadius: 10,
        padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#374151",
        transition: "background 0.2s",
    },
    errorBox: {
        background: "#fef2f2", border: "1px solid #fecaca",
        borderRadius: 12, padding: "12px 16px", color: "#dc2626",
        fontSize: 14, marginBottom: 20,
    },
    card: {
        background: "#fff", borderRadius: 16,
        border: "1px solid #e5e7eb",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        padding: "24px", marginBottom: 20,
    },
    cardTitle: { fontSize: 20, fontWeight: 700, color: "#111827", marginBottom: 8 },
    cardSubtitle: { fontSize: 14, color: "#6b7280", marginBottom: 20 },
    createForm: { display: "flex", gap: 12, flexWrap: "wrap" },
    input: {
        flex: 1, minWidth: 220,
        border: "1.5px solid #d1d5db", borderRadius: 10,
        padding: "11px 14px", fontSize: 14, color: "#111827",
        fontFamily: "'Inter',sans-serif", transition: "border-color 0.2s",
    },
    createBtn: {
        background: "linear-gradient(135deg,#16a34a,#22c55e)",
        border: "none", borderRadius: 10, color: "#fff",
        padding: "11px 24px", fontSize: 14, fontWeight: 700,
        fontFamily: "'Inter',sans-serif",
        boxShadow: "0 2px 12px rgba(34,197,94,0.3)",
        transition: "opacity 0.2s",
        whiteSpace: "nowrap",
    },
    teamHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, flexWrap: "wrap", gap: 12 },
    teamName: { fontSize: 22, fontWeight: 800, color: "#111827", margin: 0 },
    teamMeta: { fontSize: 13, color: "#6b7280", marginTop: 4 },
    statsBadge: {
        display: "flex", alignItems: "baseline", gap: 4,
        background: "#f0fdf4", borderRadius: 12, padding: "8px 16px",
        border: "1px solid #bbf7d0",
    },
    statNum: { fontSize: 24, fontWeight: 800, color: "#16a34a" },
    statLabel: { fontSize: 13, color: "#15803d" },
    progressWrap: { display: "flex", alignItems: "center", gap: 12, marginBottom: 24 },
    progressBar: { flex: 1, height: 8, background: "#f3f4f6", borderRadius: 4, overflow: "hidden" },
    progressFill: { height: "100%", borderRadius: 4, transition: "width 0.5s ease" },
    progressLabel: { fontSize: 12, color: "#6b7280", whiteSpace: "nowrap" },
    sectionTitle: { fontSize: 15, fontWeight: 700, color: "#374151", marginBottom: 12, marginTop: 0 },
    emptyText: { color: "#9ca3af", fontSize: 14, fontStyle: "italic" },
    memberList: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 },
    memberRow: {
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#f9fafb", borderRadius: 10, padding: "10px 14px",
        border: "1px solid #e5e7eb",
    },
    memberInfo: { display: "flex", alignItems: "center", gap: 12 },
    memberAvatar: {
        width: 36, height: 36, borderRadius: "50%",
        background: "linear-gradient(135deg,#22c55e,#16a34a)",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontWeight: 700, fontSize: 14, flexShrink: 0,
    },
    memberName: { display: "block", fontWeight: 600, fontSize: 14, color: "#111827" },
    memberEmail: { display: "block", fontSize: 12, color: "#6b7280" },
    removeBtn: {
        background: "#fef2f2", color: "#dc2626",
        border: "1px solid #fecaca", borderRadius: 8,
        padding: "5px 12px", fontSize: 12, fontWeight: 600,
        cursor: "pointer", fontFamily: "'Inter',sans-serif",
        transition: "background 0.15s",
    },
    youBadge: { fontSize: 12, color: "#16a34a", fontWeight: 700, background: "#f0fdf4", padding: "4px 10px", borderRadius: 8 },
    requestsHeader: { display: "flex", alignItems: "center", gap: 10, marginBottom: 12 },
    badgeCount: {
        background: "#ef4444", color: "#fff",
        borderRadius: "50%", width: 22, height: 22,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        fontSize: 12, fontWeight: 700,
    },
    requestList: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 },
    requestRow: {
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#fafafa", borderRadius: 10, padding: "10px 14px",
        border: "1px solid #e5e7eb", flexWrap: "wrap", gap: 8,
    },
    actionBtns: { display: "flex", gap: 8 },
    approveBtn: {
        background: "#f0fdf4", color: "#16a34a",
        border: "1px solid #86efac", borderRadius: 8,
        padding: "6px 14px", fontSize: 13, fontWeight: 700,
        cursor: "pointer", fontFamily: "'Inter',sans-serif",
        transition: "background 0.15s",
    },
    rejectBtn: {
        background: "#fef2f2", color: "#dc2626",
        border: "1px solid #fecaca", borderRadius: 8,
        padding: "6px 14px", fontSize: 13, fontWeight: 700,
        cursor: "pointer", fontFamily: "'Inter',sans-serif",
        transition: "background 0.15s",
    },
};

export default LeaderDashboard;
