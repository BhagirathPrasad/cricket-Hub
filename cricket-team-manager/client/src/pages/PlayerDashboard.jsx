import { useEffect, useState, useMemo, useCallback } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

const PlayerDashboard = () => {
    const { user } = useAuth();

    const [team, setTeam] = useState(null);
    const [fines, setFines] = useState([]);
    const [matches, setMatches] = useState([]);
    const [joiningMatchId, setJoiningMatchId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    /* ---------------- FETCH DATA ---------------- */
    const fetchData = useCallback(async () => {
        try {
            setError("");

            const requests = [
                api.get("/fines"),
                api.get("/matches")
            ];

            if (user?.team) {
                requests.push(api.get(`/teams/${user.team}`));
            }

            const responses = await Promise.all(requests);

            // fines always first
            setFines(responses[0]?.data?.data || []);

            // matches always second
            setMatches(responses[1]?.data?.data || []);

            // team exists only if requested
            if (responses[2]) {
                setTeam(responses[2].data.data);
            }
        } catch (err) {
            console.error(err);
            setError("Failed to load dashboard data");
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (user) fetchData();
    }, [user, fetchData]);

    /* ---------------- MEMOIZED CALCULATIONS ---------------- */
    const unpaidFines = useMemo(
        () => fines.filter((f) => !f.isPaid),
        [fines]
    );

    const totalFineAmount = useMemo(
        () =>
            unpaidFines.reduce(
                (acc, curr) => acc + curr.amount,
                0
            ),
        [unpaidFines]
    );

    const teamMatches = useMemo(() => {
        if (!team || !matches.length) return [];
        return matches.filter(m => m.team?._id === team._id || m.team === team._id);
    }, [team, matches]);

    /* ---------- JOIN MATCH ---------- */
    const handleJoinMatch = async (matchId) => {
        try {
            setJoiningMatchId(matchId);
            await api.put(`/matches/${matchId}/join`);

            // Refresh matches
            const res = await api.get('/matches');
            setMatches(res.data.data || []);
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to join match');
        } finally {
            setJoiningMatchId(null);
        }
    };

    /* ---------- LEAVE MATCH ---------- */
    const handleLeaveMatch = async (matchId) => {
        try {
            setJoiningMatchId(matchId);
            await api.put(`/matches/${matchId}/leave`);

            // Refresh matches
            const res = await api.get('/matches');
            setMatches(res.data.data || []);
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to leave match');
        } finally {
            setJoiningMatchId(null);
        }
    };

    /* ---------------- LOADING UI ---------------- */
    if (loading) {
        return (
            <Layout>
                <div className="text-center py-20 font-semibold">
                    Loading dashboard...
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">
                Player Dashboard 🏏
            </h1>

            {/* ERROR MESSAGE */}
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

            {/* UPCOMING MATCHES SECTION */}
            {team && teamMatches.length > 0 && (
                <div className="bg-white p-6 rounded-xl shadow mb-6">
                    <h3 className="text-2xl font-bold mb-4">
                        📅 Team Matches
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {teamMatches.map((match) => {
                            const hasJoined = match.joinedMembers?.some(
                                (member) => member._id === user?._id || member === user?._id
                            );
                            const isFull = match.joinedMembers?.length >= match.requiredMembers;

                            return (
                                <div
                                    key={match._id}
                                    className="border rounded-lg p-4 hover:shadow-md transition bg-orange-50"
                                >
                                    <h4 className="text-lg font-bold mb-2">
                                        vs {match.opponent}
                                    </h4>
                                    <p className="text-sm text-gray-600 mb-1">
                                        📅 {new Date(
                                            match.date
                                        ).toLocaleDateString("en-IN")}
                                    </p>
                                    <p className="text-sm text-gray-600 mb-1">
                                        🕐 {match.time || "TBD"}
                                    </p>
                                    <p className="text-sm text-gray-600 mb-2">
                                        📍 {match.location?.address ||
                                            "Location TBD"}
                                    </p>

                                    {/* MEMBER COUNT */}
                                    <div className="mb-3 p-2 bg-white rounded text-center">
                                        <p className="text-xs text-gray-500">Players Joined</p>
                                        <p className="text-lg font-bold text-orange-600">
                                            {match.joinedMembers?.length || 0} / {match.requiredMembers || 11}
                                        </p>
                                    </div>

                                    <div className="flex gap-2">
                                        {hasJoined ? (
                                            <button
                                                onClick={() => handleLeaveMatch(match._id)}
                                                disabled={joiningMatchId === match._id}
                                                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded text-sm font-bold disabled:opacity-50 transition"
                                            >
                                                {joiningMatchId === match._id ? "Leaving..." : "Leave"}
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => handleJoinMatch(match._id)}
                                                disabled={joiningMatchId === match._id || isFull}
                                                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded text-sm font-bold disabled:opacity-50 transition"
                                            >
                                                {joiningMatchId === match._id
                                                    ? "Joining..."
                                                    : isFull
                                                    ? "Match Full"
                                                    : "Join"}
                                            </button>
                                        )}
                                    </div>

                                    <span
                                        className={`block mt-2 px-3 py-1 rounded-full text-xs font-bold text-center ${
                                            match.status === "upcoming"
                                                ? "bg-blue-100 text-blue-800"
                                                : match.status === "completed"
                                                ? "bg-gray-100 text-gray-800"
                                                : "bg-red-100 text-red-800"
                                        }`}
                                    >
                                        {match.status?.toUpperCase() || "UPCOMING"}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ALL UPCOMING MATCHES */}
            <div className="bg-white p-6 rounded-xl shadow mb-6">
                <h3 className="text-2xl font-bold mb-4">
                    🏏 All Upcoming Matches
                </h3>
                {matches.length === 0 ? (
                    <p className="text-gray-600">No matches scheduled yet.</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {matches
                            .filter((m) => m.status === "upcoming")
                            .sort((a, b) => new Date(a.date) - new Date(b.date))
                            .map((match) => {
                                const hasJoined = match.joinedMembers?.some(
                                    (member) => member._id === user?._id || member === user?._id
                                );
                                const isFull = match.joinedMembers?.length >= match.requiredMembers;

                                return (
                                    <div
                                        key={match._id}
                                        className="border rounded-lg p-4 hover:shadow-md transition bg-blue-50"
                                    >
                                        <h4 className="text-lg font-bold mb-2">
                                            vs {match.opponent}
                                        </h4>
                                        <p className="text-sm text-gray-600 mb-1">
                                            📅 {new Date(
                                                match.date
                                            ).toLocaleDateString("en-IN")}
                                        </p>
                                        <p className="text-sm text-gray-600 mb-1">
                                            🕐 {match.time || "TBD"}
                                        </p>
                                        <p className="text-sm text-gray-600 mb-2">
                                            📍 {match.location?.address ||
                                                "Location TBD"}
                                        </p>

                                        {/* MEMBER COUNT */}
                                        <div className="mb-3 p-2 bg-white rounded text-center">
                                            <p className="text-xs text-gray-500">Players Joined</p>
                                            <p className="text-lg font-bold text-blue-600">
                                                {match.joinedMembers?.length || 0} / {match.requiredMembers || 11}
                                            </p>
                                            {isFull && (
                                                <p className="text-xs text-red-600 font-semibold">
                                                    Match Full ⚠️
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex gap-2">
                                            {hasJoined ? (
                                                <button
                                                    onClick={() => handleLeaveMatch(match._id)}
                                                    disabled={joiningMatchId === match._id}
                                                    className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded text-sm font-bold disabled:opacity-50 transition"
                                                >
                                                    {joiningMatchId === match._id ? "Leaving..." : "Leave"}
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => handleJoinMatch(match._id)}
                                                    disabled={joiningMatchId === match._id || isFull}
                                                    className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded text-sm font-bold disabled:opacity-50 transition"
                                                >
                                                    {joiningMatchId === match._id
                                                        ? "Joining..."
                                                        : isFull
                                                        ? "Match Full"
                                                        : "Join Match"}
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex justify-between items-center mt-3">
                                            <span className="text-xs font-bold text-blue-600">
                                                {match.team?.name || "Team"}
                                            </span>
                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                                hasJoined
                                                    ? "bg-green-100 text-green-800"
                                                    : "bg-yellow-100 text-yellow-800"
                                            }`}>
                                                {hasJoined ? "✓ Joined" : "Available"}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                    </div>
                )}
            </div>

            {/* DASHBOARD GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* PLAYER STATUS */}
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-xl font-bold mb-4">
                        My Status
                    </h3>

                    <p className="mb-2">
                        <span className="font-semibold">
                            Team:
                        </span>{" "}
                        {team?.name || "Not in a team"}
                    </p>

                    <p className="mb-2">
                        <span className="font-semibold">
                            Team Leader:
                        </span>{" "}
                        {team?.leader?.username || "Unknown"}
                    </p>

                    <p>
                        <span className="font-semibold">
                            Role:
                        </span>{" "}
                        {user?.role
                            ?.charAt(0)
                            .toUpperCase() +
                            user?.role?.slice(1)}
                    </p>
                </div>

                {/* FINES SECTION */}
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
                                ₹{totalFineAmount}
                            </p>

                            <ul className="space-y-3 max-h-60 overflow-y-auto">
                                {unpaidFines.map((fine) => (
                                    <li
                                        key={fine._id}
                                        className="border-b pb-2 text-sm"
                                    >
                                        <div className="flex justify-between">
                                            <span>
                                                {fine.reason}
                                            </span>
                                            <span className="font-bold">
                                                ₹{fine.amount}
                                            </span>
                                        </div>

                                        <div className="text-xs text-gray-500">
                                            {new Date(
                                                fine.date
                                            ).toLocaleDateString()}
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
