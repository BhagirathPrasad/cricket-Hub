import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

/* =====================================================
   HELPERS
===================================================== */

const handleApiError = (err, fallback = "Something went wrong") => {
    console.error(err);
    return (
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        fallback
    );
};

/* =====================================================
   MAIN PAGE
===================================================== */

const Teams = () => {
    const { user, refreshUser } = useAuth();

    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionId, setActionId] = useState(null); // which team action is in progress

    /* ---------------- FETCH TEAMS ---------------- */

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

    useEffect(() => {
        fetchTeams();
    }, [fetchTeams]);

    /* ---------------- PERMISSION CHECKS ---------------- */

    // Player can join only if they have no team
    const canJoin = useMemo(() => {
        return user?.role === "player" && !user?.team;
    }, [user?.role, user?.team]);

    // Player can leave if they have a team
    const canLeave = useMemo(() => {
        return user?.role === "player" && !!user?.team;
    }, [user?.role, user?.team]);

    /* ---------------- JOIN TEAM ---------------- */

    const handleJoin = useCallback(async (teamId) => {
        try {
            setActionId(teamId);
            await api.post(`/teams/${teamId}/join`);
            toast.success("Join request sent! Wait for leader approval 🏏");

            // Mark team as requested without refetching
            setTeams(prev =>
                prev.map(t => t._id === teamId ? { ...t, requested: true } : t)
            );
        } catch (err) {
            toast.error(handleApiError(err, "Failed to send join request"));
        } finally {
            setActionId(null);
        }
    }, []);

    /* ---------------- LEAVE TEAM ---------------- */

    const handleLeave = useCallback(async (teamId) => {
        if (!window.confirm("Are you sure you want to leave this team?")) return;

        try {
            setActionId(teamId);
            await api.post(`/teams/${teamId}/leave`);
            toast.success("You have left the team");

            // Refresh user so user.team becomes null in context
            await refreshUser();

            // Refresh teams list
            await fetchTeams();
        } catch (err) {
            toast.error(handleApiError(err, "Failed to leave team"));
        } finally {
            setActionId(null);
        }
    }, [refreshUser, fetchTeams]);

    /* ---------------- LOADING ---------------- */

    if (loading) {
        return (
            <Layout>
                <div className="text-center py-20 font-semibold">
                    Loading teams...
                </div>
            </Layout>
        );
    }

    /* ---------------- UI ---------------- */

    return (
        <Layout>
            {/* HEADER */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold">Teams 🏏</h1>
                    {user?.role === "player" && (
                        <p className="text-gray-500 text-sm mt-1">
                            {user.team
                                ? "You are already in a team. You can leave to join another."
                                : "Browse teams below and send a join request."}
                        </p>
                    )}
                </div>
                <button
                    onClick={fetchTeams}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                    Refresh
                </button>
            </div>

            {/* ERROR */}
            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-6">
                    {error}
                </div>
            )}

            {/* TEAM GRID */}
            {teams.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {teams.map((team) => (
                        <TeamCard
                            key={team._id}
                            team={team}
                            user={user}
                            canJoin={canJoin}
                            canLeave={canLeave}
                            actionId={actionId}
                            onJoin={handleJoin}
                            onLeave={handleLeave}
                        />
                    ))}
                </div>
            ) : (
                <p className="text-gray-600 text-center py-16">
                    No teams found. Leaders can create teams from their dashboard.
                </p>
            )}
        </Layout>
    );
};

/* =====================================================
   TEAM CARD
===================================================== */

const TeamCard = ({ team, user, canJoin, canLeave, actionId, onJoin, onLeave }) => {

    // Check if this is the player's current team
    const isMyTeam = user?.team &&
        (user.team === team._id || user.team?._id === team._id || user.team?.toString() === team._id?.toString());

    const isBusy = actionId === team._id;

    return (
        <div className={`bg-white p-6 rounded-xl shadow hover:shadow-md transition border-2 ${isMyTeam ? "border-blue-500" : "border-transparent"}`}>

            {/* MY TEAM BADGE */}
            {isMyTeam && (
                <span className="inline-block mb-2 px-2 py-1 text-xs font-bold bg-blue-100 text-blue-700 rounded-full">
                    ✅ Your Team
                </span>
            )}

            <h3 className="text-xl font-bold mb-2">{team.name}</h3>

            <p className="text-gray-600 mb-1">
                Members: <span className="font-semibold">{team.members?.length || 0}</span> / 11
            </p>

            <p className="text-sm text-gray-500 mb-4">
                Leader: <span className="font-medium">{team.leader?.username || "Unknown"}</span>
            </p>

            {/* ACTIONS */}
            <div className="space-y-2">

                {/* PLAYER: JOIN */}
                {canJoin && (
                    <button
                        disabled={isBusy || team.requested || (team.members?.length >= 11)}
                        onClick={() => onJoin(team._id)}
                        className={`w-full py-2 rounded text-white font-semibold transition
                        ${team.requested
                                ? "bg-gray-400 cursor-not-allowed"
                                : team.members?.length >= 11
                                    ? "bg-gray-300 cursor-not-allowed text-gray-600"
                                    : "bg-indigo-600 hover:bg-indigo-700"
                            }`}
                    >
                        {isBusy ? "Sending..." : team.requested ? "Request Sent ✓" : team.members?.length >= 11 ? "Team Full" : "Request to Join"}
                    </button>
                )}

                {/* PLAYER: LEAVE (only shown for player's current team) */}
                {canLeave && isMyTeam && (
                    <button
                        disabled={isBusy}
                        onClick={() => onLeave(team._id)}
                        className="w-full py-2 rounded bg-red-500 hover:bg-red-600 text-white font-semibold transition disabled:opacity-50"
                    >
                        {isBusy ? "Leaving..." : "Leave Team"}
                    </button>
                )}

                {/* PLAYER: WAITING (in a different team — show info only) */}
                {user?.role === "player" && user.team && !isMyTeam && (
                    <p className="text-xs text-gray-400 text-center italic">
                        Leave your current team first to join this one
                    </p>
                )}

            </div>
        </div>
    );
};

export default Teams;
