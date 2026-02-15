import { useEffect, useState, useMemo, useCallback } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

const PlayerDashboard = () => {
    const { user } = useAuth();

    const [team, setTeam] = useState(null);
    const [fines, setFines] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    /* ---------------- FETCH DATA ---------------- */
    const fetchData = useCallback(async () => {
        try {
            setError("");

            const requests = [api.get("/fines")];

            if (user?.team) {
                requests.push(api.get(`/teams/${user.team}`));
            }

            const responses = await Promise.all(requests);

            // fines always first
            setFines(responses[0].data.data);

            // team exists only if requested
            if (responses[1]) {
                setTeam(responses[1].data.data);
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
