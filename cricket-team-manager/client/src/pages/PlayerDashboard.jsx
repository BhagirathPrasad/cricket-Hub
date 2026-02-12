import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const PlayerDashboard = () => {
    const { user } = useAuth();

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">Player Dashboard</h1>
            <div className="bg-white p-6 rounded shadow mb-6">
                <h2 className="text-2xl font-bold mb-4">Welcome, {user.username}</h2>
                <p>View your team schedule and fines status.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-4">My Status</h3>
                    <p>Team: {user.team ? 'Member' : 'Not in a team'}</p>
                </div>
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-4">Outstanding Fines</h3>
                    <p className="text-green-600 font-bold">No outstanding fines</p>
                </div>
            </div>
        </Layout>
    );
};

export default PlayerDashboard;
