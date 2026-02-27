import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

/* ─────────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────────── */
const fmt = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
});

const fmtDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric",
    });

const apiErr = (err) =>
    err?.response?.data?.message || err?.message || "Something went wrong";

/* ─────────────────────────────────────────────────
   STATUS BADGE
───────────────────────────────────────────────── */
const StatusBadge = ({ status }) => {
    const styles = {
        paid: "bg-green-100 text-green-700 border-green-200",
        pending: "bg-amber-100 text-amber-700 border-amber-200",
        waived: "bg-gray-100  text-gray-600  border-gray-200",
    };
    return (
        <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${styles[status] || styles.pending}`}>
            {status?.toUpperCase() || "PENDING"}
        </span>
    );
};

/* ─────────────────────────────────────────────────
   ASSIGN FINE MODAL (leader/admin only)
───────────────────────────────────────────────── */
const REASONS = [
    "Late arrival",
    "Absent on match day",
    "Left before match ended",
    "Did not attend practice",
    "Indiscipline",
    "Other",
];

const AssignFineModal = ({ members, preselected, myTeamId, onClose, onSuccess }) => {
    const { user } = useAuth();
    const [form, setForm] = useState({
        user: preselected?._id || "",
        reason: REASONS[0],
        customReason: "",
        amount: "",
    });
    const [busy, setBusy] = useState(false);

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    const handleSubmit = async (e) => {
        e.preventDefault();

        const reason = form.reason === "Other" ? form.customReason.trim() : form.reason;
        const amount = Number(form.amount);
        // Prefer freshly-fetched myTeamId over stale user.team from AuthContext
        const teamId = myTeamId || user?.team?._id || user?.team;

        if (!form.user) return toast.error("Select a player");
        if (!reason) return toast.error("Enter a reason");
        if (!amount || amount < 1) return toast.error("Enter a valid amount (₹ ≥ 1)");
        if (!teamId) return toast.error("You must have a team to assign fines");

        try {
            setBusy(true);
            await api.post("/fines", { user: form.user, team: teamId, reason, amount });
            toast.success("Fine assigned! 💰");
            onSuccess();
            onClose();
        } catch (err) {
            toast.error(apiErr(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">

                <div className="flex justify-between items-center p-5 border-b">
                    <h2 className="text-xl font-bold">⚠️ Assign Fine</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-2xl">×</button>
                </div>

                <form onSubmit={handleSubmit} className="p-5 space-y-4">

                    {/* Player select */}
                    <div>
                        <label className="block text-sm font-semibold mb-1">Player *</label>
                        <select
                            value={form.user}
                            onChange={e => set("user", e.target.value)}
                            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-400 outline-none"
                            required
                        >
                            <option value="">— Select player —</option>
                            {members.map(m => (
                                <option key={m._id} value={m._id}>
                                    {m.username} ({m.email})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Reason */}
                    <div>
                        <label className="block text-sm font-semibold mb-1">Reason *</label>
                        <select
                            value={form.reason}
                            onChange={e => set("reason", e.target.value)}
                            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-400 outline-none"
                        >
                            {REASONS.map(r => <option key={r}>{r}</option>)}
                        </select>
                        {form.reason === "Other" && (
                            <input
                                type="text"
                                placeholder="Describe the reason…"
                                value={form.customReason}
                                onChange={e => set("customReason", e.target.value)}
                                className="w-full mt-2 border rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-400 outline-none"
                                required
                            />
                        )}
                    </div>

                    {/* Amount */}
                    <div>
                        <label className="block text-sm font-semibold mb-1">Fine Amount (₹) *</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                            <input
                                type="number"
                                min="1"
                                step="1"
                                placeholder="e.g. 500"
                                value={form.amount}
                                onChange={e => set("amount", e.target.value)}
                                className="w-full border rounded-lg pl-7 pr-4 py-2 focus:ring-2 focus:ring-red-400 outline-none"
                                required
                            />
                        </div>
                        {form.amount && (
                            <p className="text-xs text-gray-500 mt-1">
                                = {fmt.format(form.amount)}
                            </p>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 pt-1">
                        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="px-5 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg disabled:opacity-50"
                        >
                            {busy ? "Assigning…" : "Assign Fine"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────────────
   TEAM MEMBERS PANEL (leader view)
───────────────────────────────────────────────── */
const MembersPanel = ({ members, fines, onAssign }) => {
    // calculate total unpaid per player
    const unpaidMap = useMemo(() => {
        const map = {};
        fines.forEach(f => {
            if (f.status !== "paid") {
                const uid = f.user?._id || f.user;
                map[uid] = (map[uid] || 0) + f.amount;
            }
        });
        return map;
    }, [fines]);

    if (!members.length) return null;

    return (
        <div className="bg-white rounded-2xl shadow-sm border mb-6 overflow-hidden">
            <div className="px-5 py-4 border-b bg-gray-50 flex justify-between items-center">
                <h2 className="font-bold text-gray-700">👥 Team Members ({members.length})</h2>
                <span className="text-xs text-gray-400">Click "Fine" to assign</span>
            </div>
            <div className="divide-y">
                {members.map(m => (
                    <div key={m._id} className="flex items-center justify-between px-5 py-3">
                        <div>
                            <p className="font-semibold text-sm">{m.username}</p>
                            <p className="text-xs text-gray-400">{m.email}</p>
                        </div>
                        <div className="flex items-center gap-4">
                            {unpaidMap[m._id] > 0 && (
                                <span className="text-xs text-red-600 font-semibold">
                                    Owes {fmt.format(unpaidMap[m._id])}
                                </span>
                            )}
                            <button
                                onClick={() => onAssign(m)}
                                className="text-xs px-3 py-1 rounded-full bg-red-50 text-red-600 hover:bg-red-100 font-semibold border border-red-200 transition"
                            >
                                + Fine
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────────────
   SUMMARY CARDS
───────────────────────────────────────────────── */
const SummaryCard = ({ label, value, color }) => (
    <div className={`bg-white rounded-xl p-4 shadow-sm border-l-4 ${color}`}>
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
);

/* ─────────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────────── */
const Fines = () => {
    const { user } = useAuth();
    const isLeaderOrAdmin = user?.role === "leader" || user?.role === "admin";

    const [fines, setFines] = useState([]);
    const [members, setMembers] = useState([]);
    const [myTeamId, setMyTeamId] = useState(null); // leader's team ID (fetched fresh)
    const [noTeam, setNoTeam] = useState(false);     // leader has no team at all
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all");
    const [showModal, setShowModal] = useState(false);
    const [preselectedMember, setPreMember] = useState(null);
    const [actionId, setActionId] = useState(null);

    /* ── fetch fines ── */
    const fetchFines = useCallback(async () => {
        try {
            const res = await api.get("/fines");
            setFines(res.data?.data?.fines || res.data?.data || []);
        } catch (err) {
            toast.error(apiErr(err));
        }
    }, []);

    /* ── fetch team members (leader only) — use /teams/my-team for reliability ── */
    const fetchMembers = useCallback(async () => {
        if (!isLeaderOrAdmin) return;
        try {
            // Use the dedicated endpoint that finds team by leader ID (avoids stale user.team)
            const res = await api.get("/teams/my-team");
            const team = res.data?.data;
            if (!team) { setNoTeam(true); return; }

            setMyTeamId(team._id); // store for AssignFineModal
            setNoTeam(false);

            // members array, excluding leader themselves
            const memberList = (team?.members || []).filter(
                m => typeof m === "object" && m._id?.toString() !== team?.leader?._id?.toString()
            );
            setMembers(memberList);
        } catch (err) {
            if (err?.response?.status === 404) {
                setNoTeam(true); // leader genuinely has no team
            }
            // silently ignore other errors
        }
    }, [isLeaderOrAdmin]);

    /* ── load on mount ── */
    useEffect(() => {
        const load = async () => {
            await Promise.all([fetchFines(), fetchMembers()]);
            setLoading(false);
        };
        load();
    }, [fetchFines, fetchMembers]);

    /* ── mark as paid ── */
    const handleMarkPaid = useCallback(async (id) => {
        try {
            setActionId(id);
            await api.put(`/fines/${id}/pay`);
            toast.success("Fine marked as paid ✓");
            setFines(prev => prev.map(f =>
                f._id === id ? { ...f, status: "paid", isPaid: true } : f
            ));
        } catch (err) {
            toast.error(apiErr(err));
        } finally {
            setActionId(null);
        }
    }, []);

    /* ── delete fine ── */
    const handleDelete = useCallback(async (id) => {
        if (!window.confirm("Delete this fine permanently?")) return;
        try {
            setActionId(id);
            await api.delete(`/fines/${id}`);
            toast.success("Fine deleted");
            setFines(prev => prev.filter(f => f._id !== id));
        } catch (err) {
            toast.error(apiErr(err));
        } finally {
            setActionId(null);
        }
    }, []);

    /* ── open modal with preselected member ── */
    const handleAssign = useCallback((member = null) => {
        setPreMember(member);
        setShowModal(true);
    }, []);

    /* ── after fine assigned ── */
    const handleAssigned = useCallback(async () => {
        await fetchFines();
    }, [fetchFines]);

    /* ── filter + sort ── */
    const displayed = useMemo(() => {
        let list = fines;
        if (filter === "paid") list = fines.filter(f => f.status === "paid" || f.isPaid);
        if (filter === "pending") list = fines.filter(f => f.status !== "paid" && !f.isPaid);
        return [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }, [fines, filter]);

    /* ── summary stats ── */
    const stats = useMemo(() => {
        const total = fines.reduce((s, f) => s + f.amount, 0);
        const paid = fines.filter(f => f.status === "paid" || f.isPaid).reduce((s, f) => s + f.amount, 0);
        const due = total - paid;
        return { total, paid, due, count: fines.length };
    }, [fines]);

    /* ── loading ── */
    if (loading) {
        return (
            <Layout>
                <div className="text-center py-20 text-gray-400 font-semibold">Loading fines…</div>
            </Layout>
        );
    }

    return (
        <Layout>
            {/* Header */}
            <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold">Fines Management 💰</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {user?.role === "player"
                            ? "Your fines overview"
                            : "Manage team fines and attendance discipline"}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => { setLoading(true); fetchFines().finally(() => setLoading(false)); }}
                        className="px-4 py-1.5 rounded-full text-sm border border-gray-300 hover:border-indigo-400 bg-white"
                    >
                        ↺ Refresh
                    </button>
                    {isLeaderOrAdmin && (
                        <button
                            onClick={() => handleAssign(null)}
                            className="px-5 py-1.5 rounded-full text-sm font-semibold bg-red-500 hover:bg-red-600 text-white transition"
                        >
                            + Assign Fine
                        </button>
                    )}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <SummaryCard label="Total Fines" value={stats.count} color="border-indigo-500" />
                <SummaryCard label="Total Amount" value={fmt.format(stats.total)} color="border-blue-500" />
                <SummaryCard label="Amount Due" value={fmt.format(stats.due)} color="border-red-500" />
                <SummaryCard label="Amount Paid" value={fmt.format(stats.paid)} color="border-green-500" />
            </div>

            {/* Team Members Panel (leader/admin only) */}
            {isLeaderOrAdmin && (
                noTeam && user?.role === "leader" ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6 flex items-start gap-3">
                        <span className="text-2xl">⚠️</span>
                        <div>
                            <p className="font-semibold text-amber-800">You don't have a team yet</p>
                            <p className="text-sm text-amber-700 mt-1">
                                Create a team from the <a href="/teams" className="underline font-medium">Teams page</a> or your{" "}
                                <a href="/leader/dashboard" className="underline font-medium">Leader Dashboard</a> to start managing fines.
                            </p>
                        </div>
                    </div>
                ) : (
                    <MembersPanel
                        members={members}
                        fines={fines}
                        onAssign={handleAssign}
                    />
                )
            )}

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-4">
                {[
                    { value: "all", label: "All" },
                    { value: "pending", label: "Pending" },
                    { value: "paid", label: "Paid" },
                ].map(f => (
                    <button
                        key={f.value}
                        onClick={() => setFilter(f.value)}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium border transition ${filter === f.value
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {/* Fines Table */}
            <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
                {displayed.length === 0 ? (
                    <div className="text-center py-16 text-gray-400">
                        <p className="text-4xl mb-2">✅</p>
                        <p className="font-semibold">No fines in this category</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-5 py-3 text-left">Player</th>
                                    <th className="px-5 py-3 text-left">Reason</th>
                                    <th className="px-5 py-3 text-left">Amount (₹)</th>
                                    <th className="px-5 py-3 text-left">Date</th>
                                    <th className="px-5 py-3 text-left">Status</th>
                                    {isLeaderOrAdmin && (
                                        <th className="px-5 py-3 text-left">Actions</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {displayed.map(fine => {
                                    const isPending = fine.status !== "paid" && !fine.isPaid;
                                    const isBusy = actionId === fine._id;
                                    return (
                                        <tr key={fine._id} className="hover:bg-gray-50 transition">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-sm">
                                                    {fine.user?.username || "Unknown"}
                                                </p>
                                                <p className="text-xs text-gray-400">
                                                    {fine.user?.email}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-gray-700">
                                                {fine.reason}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className={`font-bold text-sm ${isPending ? "text-red-600" : "text-green-600"}`}>
                                                    {fmt.format(fine.amount)}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-gray-500">
                                                {fine.createdAt ? fmtDate(fine.createdAt) : "—"}
                                            </td>

                                            <td className="px-5 py-4">
                                                <StatusBadge status={fine.isPaid ? "paid" : fine.status} />
                                            </td>

                                            {isLeaderOrAdmin && (
                                                <td className="px-5 py-4">
                                                    <div className="flex gap-3 items-center">
                                                        {isPending && (
                                                            <button
                                                                disabled={isBusy}
                                                                onClick={() => handleMarkPaid(fine._id)}
                                                                className="text-xs text-green-600 hover:text-green-800 font-semibold disabled:opacity-50"
                                                            >
                                                                {isBusy ? "…" : "✓ Mark Paid"}
                                                            </button>
                                                        )}
                                                        <button
                                                            disabled={isBusy}
                                                            onClick={() => handleDelete(fine._id)}
                                                            className="text-xs text-red-500 hover:text-red-700 font-semibold disabled:opacity-50"
                                                        >
                                                            🗑 Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Assign Fine Modal */}
            {showModal && (
                <AssignFineModal
                    members={members}
                    preselected={preselectedMember}
                    myTeamId={myTeamId}
                    onClose={() => { setShowModal(false); setPreMember(null); }}
                    onSuccess={handleAssigned}
                />
            )}
        </Layout>
    );
};

export default Fines;
