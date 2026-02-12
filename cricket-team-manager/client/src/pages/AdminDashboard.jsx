import { useEffect, useState } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/admin/stats');
                setStats(res.data.data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) return <Layout>Loading...</Layout>;

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-2 text-gray-700">Total Users</h3>
                    <p className="text-4xl text-blue-600 font-bold">{stats?.users}</p>
                </div>
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-2 text-gray-700">Total Teams</h3>
                    <p className="text-4xl text-green-600 font-bold">{stats?.teams}</p>
                </div>
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-2 text-gray-700">Total Matches</h3>
                    <p className="text-4xl text-purple-600 font-bold">{stats?.matches}</p>
                </div>
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="text-xl font-bold mb-2 text-gray-700">Fines Collected</h3>
                    <p className="text-4xl text-red-600 font-bold">₹{stats?.total_collected}</p>
                </div>
            </div>
            {/* Add more sections for User Management later */}
        </Layout>
    );
};

export default AdminDashboard;
