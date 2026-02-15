import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";

/* ---------- STATUS STYLES ---------- */
const statusStyles = {
    upcoming: "bg-blue-100 text-blue-800",
    completed: "bg-gray-100 text-gray-800",
    cancelled: "bg-red-100 text-red-800",
};

/* ---------- MATCH CARD ---------- */
const MatchCard = ({ match }) => {
    const formattedDate = useMemo(() => {
        return new Date(match.date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }, [match.date]);

    return (
        <div className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition duration-200">
            <h3 className="text-xl font-bold mb-2">
                vs {match.opponent}
            </h3>

            <p className="text-gray-600 text-sm mb-1">
                {formattedDate} • {match.time}
            </p>

            <p className="text-gray-500 text-sm">
                {match.location?.address || "Location TBD"}
            </p>

            <div className="mt-4 pt-4 border-t text-center">
                <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${statusStyles[match.status] ||
                        "bg-gray-100 text-gray-700"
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
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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
                        <MatchCard key={match._id} match={match} />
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
