import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

const LeaderDashboard = () => {
    const { user } = useAuth();

    /* ---------------- STATE ---------------- */
    const [team, setTeam] = useState(null);
    const [teamName, setTeamName] = useState("");

    const [loading, setLoading] = useState(true);
    const [creatingTeam, setCreatingTeam] = useState(false);
    const [actionId, setActionId] = useState(null);
    const [error, setError] = useState("");

    /* ---------------- API WRAPPER (PRO) ---------------- */
    const request = async (fn, fallback) => {
        try {
            setError("");
            return await fn();
        } catch (err) {
            console.error(err);
            setError(err?.response?.data?.error || fallback);
            throw err;
        }
    };

    /* ---------------- FETCH TEAM ---------------- */
    const fetchTeam = useCallback(async () => {
        if (!user?.team) {
            setLoading(false);
            return;
        }

        try {
            const { data } = await request(
                () => api.get(`/teams/${user.team}`),
                "Failed to load team"
            );
            setTeam(data.data);
        } finally {
            setLoading(false);
        }
    }, [user?.team]);

    useEffect(() => {
        fetchTeam();
    }, [fetchTeam]);

    /* ---------------- REFRESH TEAM (NEW) ---------------- */
    const refreshTeam = useCallback(async () => {
        setLoading(true);
        await fetchTeam();
    }, [fetchTeam]);

    /* ---------------- CREATE TEAM ---------------- */
    const handleCreateTeam = async (e) => {
        e.preventDefault();
        if (!teamName.trim()) return;

        try {
            setCreatingTeam(true);

            const { data } = await request(
                () => api.post("/teams", { name: teamName.trim() }),
                "Failed to create team"
            );

            setTeam(data.data);
            setTeamName("");
        } finally {
            setCreatingTeam(false);
        }
    };

    /* ---------------- APPROVE REQUEST ---------------- */
    const handleApproveRequest = useCallback(async (userId) => {
        if (!team?._id) return;

        try {
            setActionId(userId);

            await request(
                () => api.put(`/teams/${team._id}/approve`, { userId }),
                "Failed to approve request"
            );

            // optimistic update
            setTeam(prev => ({
                ...prev,
                joinRequests: prev.joinRequests.filter(
                    r => r._id !== userId
                ),
            }));
        } finally {
            setActionId(null);
        }
    }, [team?._id]);

    /* ---------------- REJECT REQUEST (NEW ⭐) ---------------- */
    const handleRejectRequest = useCallback(async (userId) => {
        if (!team?._id) return;

        try {
            setActionId(userId);

            await request(
                () => api.put(`/teams/${team._id}/reject`, { userId }),
                "Failed to reject request"
            );

            setTeam(prev => ({
                ...prev,
                joinRequests: prev.joinRequests.filter(
                    r => r._id !== userId
                ),
            }));
        } finally {
            setActionId(null);
        }
    }, [team?._id]);

    /* ---------------- REMOVE MEMBER ---------------- */
    const handleRemoveMember = useCallback(async (member) => {
        if (!window.confirm(`Remove ${member.username}?`)) return;

        try {
            setActionId(member._id);

            await request(
                () =>
                    api.put(`/teams/${team._id}/remove`, {
                        userId: member._id,
                    }),
                "Failed to remove member"
            );

            setTeam(prev => ({
                ...prev,
                members: prev.members.filter(
                    m => m._id !== member._id
                ),
            }));
        } finally {
            setActionId(null);
        }
    }, [team?._id]);

    /* ---------------- DERIVED TEAM DATA (PRO) ---------------- */
    const teamStats = useMemo(() => {
        if (!team) return null;

        const memberCount = team.members?.length || 0;
        const maxMembers = team.maxMembers || 11;

        return {
            memberCount,
            slotsLeft: maxMembers - memberCount,
        };
    }, [team]);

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
            <div className="flex justify-between mb-8">
                <h1 className="text-3xl font-bold">
                    Leader Dashboard 🏏
                </h1>

                {team && (
                    <button
                        onClick={refreshTeam}
                        className="bg-blue-600 text-white px-4 py-2 rounded"
                    >
                        Refresh
                    </button>
                )}
            </div>

            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-6">
                    {error}
                </div>
            )}

            {/* ---------------- TEAM SECTION ---------------- */}
            <div className="bg-white p-6 rounded-xl shadow mb-6">
                <h2 className="text-2xl font-bold mb-4">
                    Welcome, {user?.username}
                </h2>

                {!team ? (
                    <form onSubmit={handleCreateTeam} className="flex gap-3">
                        <input
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="Enter team name"
                            className="border p-2 rounded w-full"
                            required
                        />
                        <button
                            disabled={creatingTeam}
                            className="bg-blue-600 text-white px-4 py-2 rounded"
                        >
                            {creatingTeam ? "Creating..." : "Create"}
                        </button>
                    </form>
                ) : (
                    <>
                        <h3 className="text-xl font-semibold">
                            Team: {team.name}
                        </h3>

                        <p className="text-gray-600 mt-1">
                            Members: {teamStats.memberCount} | Slots Left: {teamStats.slotsLeft}
                        </p>

                        <ul className="mt-5 space-y-2">
                            {team.members.map(member => (
                                <li
                                    key={member._id}
                                    className="flex justify-between bg-gray-50 p-2 rounded"
                                >
                                    <span>
                                        {member.username} ({member.email})
                                    </span>

                                    {member._id !== user._id && (
                                        <button
                                            disabled={actionId === member._id}
                                            onClick={() =>
                                                handleRemoveMember(member)
                                            }
                                            className="text-red-500"
                                        >
                                            Remove
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>

            {/* ---------------- JOIN REQUESTS ---------------- */}
            {team && (
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-xl font-bold mb-4">
                        Pending Join Requests
                    </h3>

                    {team.joinRequests?.length ? (
                        team.joinRequests.map(req => (
                            <div
                                key={req._id}
                                className="flex justify-between border-b py-2"
                            >
                                <span>{req.username}</span>

                                <div className="space-x-2">
                                    <button
                                        disabled={actionId === req._id}
                                        onClick={() =>
                                            handleApproveRequest(req._id)
                                        }
                                        className="bg-green-500 text-white px-3 py-1 rounded"
                                    >
                                        Approve
                                    </button>

                                    <button
                                        disabled={actionId === req._id}
                                        onClick={() =>
                                            handleRejectRequest(req._id)
                                        }
                                        className="bg-red-500 text-white px-3 py-1 rounded"
                                    >
                                        Reject
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="text-gray-500 italic">
                            No pending requests
                        </p>
                    )}
                </div>
            )}
        </Layout>
    );
};

export default LeaderDashboard;
