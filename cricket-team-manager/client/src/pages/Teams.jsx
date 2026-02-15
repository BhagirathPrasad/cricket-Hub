import { useEffect, useState } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const Teams = () => {
    const { user } = useAuth();
    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTeams = async () => {
            try {
                const res = await api.get('/teams');
                // Adjust based on actual API response structure for list
                setTeams(res.data.data || []);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchTeams();
    }, []);

    if (loading) return <Layout>Loading...</Layout>;

    return (
        <Layout>
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Teams</h1>
                {/* Add Create Team Button Logic Here if needed */}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {teams.length > 0 ? (
                    teams.map(team => (
                        <div key={team._id} className="bg-white p-6 rounded shadow hover:shadow-md transition">
                            <h3 className="text-xl font-bold mb-2">{team.name}</h3>
                            <p className="text-gray-600 mb-4">Members: {team.members?.length || 0}</p>
                            <p className="text-sm text-gray-500">Leader: {team.leader?.username || 'Unknown'}</p>
                        </div>
                    ))
                ) : (
                    <p className="text-gray-600">No teams found.</p>
                )}
            </div>
        </Layout>
    );
};

export default Teams;
