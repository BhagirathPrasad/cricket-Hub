import { useEffect, useState } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const Teams = () => {
    const { user } = useAuth();
    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [joiningTeamId, setJoiningTeamId] = useState(null);

    useEffect(() => {
        fetchTeams();
    }, []);

    const fetchTeams = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await api.get('/teams');
            setTeams(res.data.data || []);
        } catch (err) {
            console.error(err);
            setError("Failed to load teams");
        } finally {
            setLoading(false);
        }
    };

    const handleJoinTeam = async (teamId) => {
        try {
            setJoiningTeamId(teamId);
            await api.post(`/teams/${teamId}/join`);

            // Refresh teams to update status
            await fetchTeams();
            alert("Join request sent successfully!");
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.message || "Failed to send join request");
        } finally {
            setJoiningTeamId(null);
        }
    };

    if (loading) return <Layout>Loading...</Layout>;

    return (
        <Layout>
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Teams 👥</h1>
                <button
                    onClick={fetchTeams}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                    Refresh
                </button>
            </div>

            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-6">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {teams.length > 0 ? (
                    teams.map(team => {
                        const isLeader = team.leader?._id === user?._id;
                        const isMember = team.members?.some(m => m._id === user?._id);
                        const hasRequested = team.joinRequests?.some(r => r._id === user?._id);

                        return (
                            <div 
                                key={team._id} 
                                className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition"
                            >
                                <h3 className="text-xl font-bold mb-2">{team.name}</h3>
                                
                                <div className="mb-4 space-y-1">
                                    <p className="text-gray-600 text-sm">
                                        👥 Members: <span className="font-bold">{team.members?.length || 0}</span>
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        👤 Leader: <span className="font-semibold">{team.leader?.username || 'Unknown'}</span>
                                    </p>
                                </div>

                                {/* ACTION BUTTON */}
                                {isLeader ? (
                                    <div className="pt-4 border-t">
                                        <span className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-bold">
                                            ✓ Your Team
                                        </span>
                                    </div>
                                ) : isMember ? (
                                    <div className="pt-4 border-t">
                                        <span className="inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold">
                                            ✓ Team Member
                                        </span>
                                    </div>
                                ) : hasRequested ? (
                                    <div className="pt-4 border-t">
                                        <span className="inline-block bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold">
                                            ⏳ Request Pending
                                        </span>
                                    </div>
                                ) : (
                                    <div className="pt-4 border-t">
                                        <button
                                            onClick={() => handleJoinTeam(team._id)}
                                            disabled={joiningTeamId === team._id}
                                            className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded font-semibold text-sm disabled:opacity-50 transition"
                                        >
                                            {joiningTeamId === team._id ? "Sending Request..." : "Join Team"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })
                ) : (
                    <div className="col-span-full text-center py-12">
                        <p className="text-gray-600 text-lg">No teams found.</p>
                        <p className="text-gray-500 text-sm mt-2">Leaders can create teams from their dashboard.</p>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default Teams;

