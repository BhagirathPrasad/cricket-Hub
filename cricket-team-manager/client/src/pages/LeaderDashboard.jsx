import { useEffect, useState } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const LeaderDashboard = () => {
    const { user } = useAuth();
    const [team, setTeam] = useState(null);
    const [teamName, setTeamName] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchTeam = async () => {
            // In a real app we'd have an endpoint to get the user's team directly
            // For now we might need to rely on user.team if populated, or fetch all teams and find
            // Let's assume user.team is the ID.
            if (user.team) {
                // Check if user is leader
            }
        };
        fetchTeam();
    }, [user]);

    const handleCreateTeam = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post('/teams', { name: teamName });
            setTeam(res.data.data);
            // Optionally update user context or force reload
            window.location.reload();
        } catch (err) {
            console.error(err);
            // toast error
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">Leader Dashboard</h1>
            <div className="bg-white p-6 rounded shadow mb-6">
                <h2 className="text-2xl font-bold mb-4">Welcome, {user.username}</h2>

                {!user.team ? (
                    <div>
                        <h3 className="text-lg font-semibold mb-2">Create a Team</h3>
                        <form onSubmit={handleCreateTeam} className="flex gap-4">
                            <input
                                type="text"
                                value={teamName}
                                onChange={(e) => setTeamName(e.target.value)}
                                placeholder="Enter Team Name"
                                className="border p-2 rounded"
                                required
                            />
                            <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded">
                                {loading ? 'Creating...' : 'Create Team'}
                            </button>
                        </form>
                    </div>
                ) : (
                    <p>You are the leader of your team. Manage matches and fines below.</p>
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-4">Pending Requests</h3>
                    {/* List join requests */}
                    <p className="text-gray-500 italic">No pending requests</p>
                </div>
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-4">Upcoming Match</h3>
                    {/* Next match details */}
                    <p className="text-gray-500 italic">No upcoming matches</p>
                </div>
            </div>
        </Layout>
    );
};

export default LeaderDashboard;
