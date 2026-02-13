import { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

const LeaderDashboard = () => {
    const { user } = useAuth();

    const [team, setTeam] = useState(null);
    const [teamName, setTeamName] = useState("");

    const [loading, setLoading] = useState(true);
    const [creatingTeam, setCreatingTeam] = useState(false);
    const [approvingId, setApprovingId] = useState(null);
    const [error, setError] = useState("");

    /* ---------------- FETCH TEAM ---------------- */
    const fetchTeam = useCallback(async () => {
        if (!user?.team) {
            setLoading(false);
            return;
        }

        try {
            const res = await api.get(`/teams/${user.team}`);
            setTeam(res.data.data);
        } catch (err) {
            console.error(err);
            setError("Failed to load team data");
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchTeam();
    }, [fetchTeam]);

    /* ---------------- CREATE TEAM ---------------- */
    const handleCreateTeam = async (e) => {
        e.preventDefault();
        setCreatingTeam(true);
        setError("");

        try {
            const res = await api.post("/teams", { name: teamName });

            // update UI instantly (NO reload)
            setTeam(res.data.data);
            setTeamName("");
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || "Failed to create team");
        } finally {
            setCreatingTeam(false);
        }
    };

    /* ---------------- APPROVE REQUEST ---------------- */
    const handleApproveRequest = async (userId) => {
        try {
            setApprovingId(userId);

            await api.put(`/teams/${team._id}/approve`, { userId });

            // Optimistic update (remove from requests)
            setTeam((prev) => ({
                ...prev,
                joinRequests: prev.joinRequests.filter(
                    (req) => req._id !== userId
                ),
            }));

            // refresh members list
            fetchTeam();
        } catch (err) {
            console.error(err);
            alert(
                err.response?.data?.error ||
                "Failed to approve request"
            );
        } finally {
            setApprovingId(null);
        }
    };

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

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">
                Leader Dashboard 🏏
            </h1>

            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-6">
                    {error}
                </div>
            )}

            {/* ---------------- TEAM SECTION ---------------- */}
            <div className="bg-white p-6 rounded-xl shadow mb-6">
                <h2 className="text-2xl font-bold mb-4">
                    Welcome, {user.username}
                </h2>

                {!team ? (
                    <div>
                        <h3 className="text-lg font-semibold mb-3">
                            Create Your Team
                        </h3>

                        <form
                            onSubmit={handleCreateTeam}
                            className="flex gap-3"
                        >
                            <input
                                type="text"
                                value={teamName}
                                onChange={(e) =>
                                    setTeamName(e.target.value)
                                }
                                placeholder="Enter team name"
                                className="border p-2 rounded w-full"
                                required
                            />

                            <button
                                type="submit"
                                disabled={creatingTeam}
                                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                            >
                                {creatingTeam
                                    ? "Creating..."
                                    : "Create"}
                            </button>
                        </form>
                    </div>
                ) : (
                    <>
                        <h3 className="text-xl font-semibold">
                            Team: {team.name}
                        </h3>

                        <p className="text-gray-600">
                            Manage your team members and join requests.
                        </p>

                        {/* MEMBERS */}
                        <div className="mt-5">
                            <h4 className="font-bold mb-2">
                                Members ({team.members?.length || 0})
                            </h4>

                            {team.members?.length ? (
                                <ul className="list-disc pl-5 space-y-1">
                                    {team.members.map((member) => (
                                        <li key={member._id}>
                                            {member.username} (
                                            {member.email})
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-500 italic">
                                    No members yet.
                                </p>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* ---------------- GRID SECTION ---------------- */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* JOIN REQUESTS */}
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-xl font-bold mb-4">
                        Pending Join Requests
                    </h3>

                    {team?.joinRequests?.length ? (
                        <ul className="space-y-3">
                            {team.joinRequests.map((req) => (
                                <li
                                    key={req._id}
                                    className="flex justify-between items-center border-b pb-2"
                                >
                                    <span>{req.username}</span>

                                    <button
                                        disabled={
                                            approvingId === req._id
                                        }
                                        onClick={() =>
                                            handleApproveRequest(
                                                req._id
                                            )
                                        }
                                        className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600 disabled:opacity-50"
                                    >
                                        {approvingId === req._id
                                            ? "Approving..."
                                            : "Approve"}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500 italic">
                            No pending requests
                        </p>
                    )}
                </div>

                {/* UPCOMING MATCH */}
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-xl font-bold mb-4">
                        Upcoming Match
                    </h3>
                    <p className="text-gray-500 italic">
                        No upcoming matches scheduled.
                    </p>
                </div>
            </div>
        </Layout>
    );
};

export default LeaderDashboard;
