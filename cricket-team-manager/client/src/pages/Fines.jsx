import { useEffect, useState } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';

const Fines = () => {
    const [fines, setFines] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFines = async () => {
            try {
                // Assuming this endpoint returns all fines for admin/leader
                const res = await api.get('/fines');
                setFines(res.data.data || []);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchFines();
    }, []);

    if (loading) return <Layout>Loading...</Layout>;

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">Fines Management</h1>
            <div className="bg-white p-6 rounded shadow">
                <div className="overflow-x-auto">
                    <table className="min-w-full leading-normal">
                        <thead>
                            <tr>
                                <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Player</th>
                                <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Reason</th>
                                <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Amount</th>
                                <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {fines.map(fine => (
                                <tr key={fine._id}>
                                    <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">{fine.user?.username || 'Unknown'}</td>
                                    <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">{fine.reason}</td>
                                    <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">₹{fine.amount}</td>
                                    <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${fine.isPaid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                            }`}>
                                            {fine.isPaid ? 'Paid' : 'Unpaid'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </Layout>
    );
};

export default Fines;
