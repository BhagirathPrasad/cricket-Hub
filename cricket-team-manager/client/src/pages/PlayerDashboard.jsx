import { useEffect, useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

/* =====================================================
   HELPER FUNCTIONS (PRO LEVEL)
===================================================== */

// API error handler
const handleApiError = (err, fallback = "Something went wrong") => {
    console.error(err);
    return (
        err?.response?.data?.message ||
        err?.message ||
        fallback
    );
};

// Format currency
const formatCurrency = (amount) => `₹${amount}`;

// Format date
const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN");

// Capitalize text
const capitalize = (text = "") =>
    text.charAt(0).toUpperCase() + text.slice(1);

// Calculate fine analytics
const calculateFineStats = (fines = []) => {
    const unpaid = fines.filter(f => !f.isPaid);

    const totalAmount = unpaid.reduce(
        (acc, curr) => acc + curr.amount,
        0
    );

    return { unpaid, totalAmount };
};

// Fetch dashboard data
const fetchDashboardData = async (user) => {
    const requests = [api.get("/fines")];

    if (user?.team) {
        requests.push(api.get(`/teams/${user.team}`));
    }

    const responses = await Promise.all(requests);

    return {
        fines: responses[0].data?.data?.fines || responses[0].data?.data || [],
        team: responses[1]?.data?.data || null,
    };
};

/* =====================================================
   COMPONENT
===================================================== */

const PlayerDashboard = () => {
    const { user, refreshUser } = useAuth();

    const [team, setTeam] = useState(null);
    const [fines, setFines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [leavingTeam, setLeavingTeam] = useState(false);
    const [error, setError] = useState("");

    /* ---------------- LOAD DATA ---------------- */

    const loadDashboard = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await fetchDashboardData(user);

            setFines(data.fines);
            setTeam(data.team);

        } catch (err) {
            setError(
                handleApiError(err, "Failed to load dashboard data")
            );
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (user) loadDashboard();
    }, [user, loadDashboard]);

    /* ---------------- LEAVE TEAM ---------------- */

    const handleLeaveTeam = useCallback(async () => {
        if (!team?._id) return;
        if (!window.confirm("Are you sure you want to leave this team?")) return;

        try {
            setLeavingTeam(true);
            await api.post(`/teams/${team._id}/leave`);
            toast.success("You have left the team");
            setTeam(null);
            await refreshUser(); // update user.team = null in context
        } catch (err) {
            toast.error(
                err?.response?.data?.message || "Failed to leave team"
            );
        } finally {
            setLeavingTeam(false);
        }
    }, [team?._id, refreshUser]);

    /* ---------------- DERIVED DATA ---------------- */

    const { unpaid: unpaidFines, totalAmount } = useMemo(
        () => calculateFineStats(fines),
        [fines]
    );

    /* ---------------- LOADING ---------------- */

    if (loading) {
        return (
            <Layout>
                <div className="text-center py-20 font-semibold">
                    Loading dashboard...
                </div>
            </Layout>
        );
    }

    /* ---------------- UI ---------------- */

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">
                Player Dashboard 🏏
            </h1>

            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-6">
                    {error}
                </div>
            )}

            {/* WELCOME CARD */}
            <div className="bg-white p-6 rounded-xl shadow mb-6">
                <h2 className="text-2xl font-bold">
                    Welcome, {user?.username}
                </h2>
                <p className="text-gray-600">
                    View your team status and fine records.
                </p>
            </div>

            {/* DASHBOARD GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* PLAYER STATUS */}
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-xl font-bold mb-4">
                        My Status
                    </h3>

                    <p className="mb-2">
                        <span className="font-semibold">Team:</span>{" "}
                        {team?.name || (
                            <span className="text-gray-400 italic">Not in a team</span>
                        )}
                    </p>

                    <p className="mb-2">
                        <span className="font-semibold">Team Leader:</span>{" "}
                        {team?.leader?.username || (
                            <span className="text-gray-400 italic">—</span>
                        )}
                    </p>

                    <p className="mb-4">
                        <span className="font-semibold">Role:</span>{" "}
                        {capitalize(user?.role)}
                    </p>

                    {/* ACTION: no team → browse teams */}
                    {!team && (
                        <Link
                            to="/teams"
                            className="inline-block w-full text-center py-2 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition"
                        >
                            Browse & Join a Team 🏏
                        </Link>
                    )}

                    {/* ACTION: has team → leave */}
                    {team && (
                        <button
                            onClick={handleLeaveTeam}
                            disabled={leavingTeam}
                            className="w-full py-2 rounded bg-red-500 hover:bg-red-600 text-white font-semibold transition disabled:opacity-50"
                        >
                            {leavingTeam ? "Leaving..." : "Leave Team"}
                        </button>
                    )}
                </div>

                {/* FINES */}
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-xl font-bold mb-4">
                        Outstanding Fines
                    </h3>

                    {fines.length === 0 ? (
                        <p className="text-green-600 font-semibold">
                            No fines recorded 🎉
                        </p>
                    ) : unpaidFines.length === 0 ? (
                        <p className="text-green-600 font-semibold">
                            All fines paid ✅
                        </p>
                    ) : (
                        <>
                            <p className="text-red-600 font-bold text-3xl mb-4">
                                {formatCurrency(totalAmount)}
                            </p>

                            <ul className="space-y-3 max-h-60 overflow-y-auto">
                                {unpaidFines.map(fine => (
                                    <li
                                        key={fine._id}
                                        className="border-b pb-2 text-sm"
                                    >
                                        <div className="flex justify-between">
                                            <span>{fine.reason}</span>
                                            <span className="font-bold">
                                                {formatCurrency(fine.amount)}
                                            </span>
                                        </div>

                                        <div className="text-xs text-gray-500">
                                            {formatDate(fine.date)}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </div>

            </div>
        </Layout>
    );
};

export default PlayerDashboard;
