import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

/* ---------- STATUS STYLES ---------- */
const statusStyles = {
    upcoming: "bg-blue-100 text-blue-800",
    completed: "bg-gray-100 text-gray-800",
    cancelled: "bg-red-100 text-red-800",
};

/* ---------- MATCH CARD ---------- */
const MatchCard = ({ match, user, onJoin, onLeave, joiningId }) => {
    const formattedDate = useMemo(() => {
        return new Date(match.date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }, [match.date]);

    const hasJoined = match.joinedMembers?.some(
        (member) => member._id === user?._id || member === user?._id
    );
    const isFull = match.joinedMembers?.length >= match.requiredMembers;

    return (
        <div className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition duration-200">
            <h3 className="text-xl font-bold mb-2">
                vs {match.opponent}
            </h3>

            <p className="text-gray-600 text-sm mb-1">
                {formattedDate} • {match.time}
            </p>

            <p className="text-gray-500 text-sm mb-3">
                {match.location?.address || "Location TBD"}
            </p>

            {/* MEMBER COUNT */}
            <div className="bg-blue-50 p-2 rounded mb-3 text-center">
                <p className="text-xs text-gray-600">Players Joined</p>
                <p className="text-lg font-bold text-blue-600">
                    {match.joinedMembers?.length || 0} / {match.requiredMembers || 11}
                </p>
                {isFull && <p className="text-xs text-red-600 font-bold">Match Full</p>}
            </div>

            {/* JOIN/LEAVE BUTTON */}
            {match.status === "upcoming" && (
                <div className="mb-3">
                    {hasJoined ? (
                        <button
                            onClick={() => onLeave(match._id)}
                            disabled={joiningId === match._id}
                            className="w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded text-sm font-bold disabled:opacity-50 transition"
                        >
                            {joiningId === match._id ? "Leaving..." : "Leave Match"}
                        </button>
                    ) : (
                        <button
                            onClick={() => onJoin(match._id)}
                            disabled={joiningId === match._id || isFull}
                            className="w-full bg-green-500 hover:bg-green-600 text-white py-2 rounded text-sm font-bold disabled:opacity-50 transition"
                        >
                            {joiningId === match._id
                                ? "Joining..."
                                : isFull
                                ? "Match Full"
                                : "Join Match"}
                        </button>
                    )}
                </div>
            )}

            <div className="flex gap-2 items-center justify-between">
                <span className="text-xs font-bold text-gray-600">
                    {match.team?.name || "Team"}
                </span>
                <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                        statusStyles[match.status] || "bg-gray-100 text-gray-700"
                    }`}
                >
                    {match.status?.toUpperCase()}
                </span>
            </div>
        </div>
    );
};

/* ---------- MAIN PAGE ---------- */
const Matches = () => {
    const { user } = useAuth();
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [joiningId, setJoiningId] = useState(null);

    /* ---------- FETCH MATCHES ---------- */
    const fetchMatches = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const res = await api.get("/matches");
            setMatches(res.data.data || []);
        } catch (err) {
            console.error(err);
            setError("Failed to load matches");
        } finally {
            setLoading(false);
        }
    }, []);

    /* ---------- JOIN MATCH ---------- */
    const handleJoinMatch = async (matchId) => {
        try {
            setJoiningId(matchId);
            await api.put(`/matches/${matchId}/join`);
            await fetchMatches();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to join match");
        } finally {
            setJoiningId(null);
        }
    };

    /* ---------- LEAVE MATCH ---------- */
    const handleLeaveMatch = async (matchId) => {
        try {
            setJoiningId(matchId);
            await api.put(`/matches/${matchId}/leave`);
            await fetchMatches();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to leave match");
        } finally {
            setJoiningId(null);
        }
    };

    useEffect(() => {
        fetchMatches();
    }, [fetchMatches]);

    /* ---------- SORT MATCHES ---------- */
    const sortedMatches = useMemo(() => {
        return [...matches].sort(
            (a, b) => new Date(a.date) - new Date(b.date)
        );
    }, [matches]);

    /* ---------- LOADING ---------- */
    if (loading) {
        return (
            <Layout>
                <div className="text-center py-20 font-semibold">
                    Loading matches...
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Matches 🏏</h1>

                <button
                    onClick={fetchMatches}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                    Refresh
                </button>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-6">
                    {error}
                </div>
            )}

            {/* MATCH GRID */}
            {sortedMatches.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sortedMatches.map((match) => (
                        <MatchCard
                            key={match._id}
                            match={match}
                            user={user}
                            onJoin={handleJoinMatch}
                            onLeave={handleLeaveMatch}
                            joiningId={joiningId}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 text-gray-500">
                    <p className="text-lg font-medium">
                        No matches scheduled
                    </p>
                    <p className="text-sm">
                        Upcoming matches will appear here.
                    </p>
                </div>
            )}
        </Layout>
    );
};

export default Matches;
