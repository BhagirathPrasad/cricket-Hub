import { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import Layout from "../components/Layout";

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState(null);

    /* ---------------- FETCH STATS ---------------- */
    const fetchStats = useCallback(async () => {
        const res = await api.get("/admin/stats");
        setStats(res.data.data);
    }, []);

    /* ---------------- FETCH USERS ---------------- */
    const fetchUsers = useCallback(async () => {
        const res = await api.get("/admin/users");
        setUsers(res.data.data);
    }, []);

    /* ---------------- INITIAL LOAD ---------------- */
    useEffect(() => {
        const loadDashboard = async () => {
            try {
                setError("");
                await Promise.all([fetchStats(), fetchUsers()]);
            } catch (err) {
                console.error(err);
                setError("Failed to load dashboard data");
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [fetchStats, fetchUsers]);

    /* ---------------- DELETE USER ---------------- */
    const handleDeleteUser = async (id) => {
        if (!window.confirm("Are you sure you want to delete this user?"))
            return;

        try {
            setDeletingId(id);

            await api.delete(`/admin/users/${id}`);

            // Optimistic UI update
            setUsers((prev) => prev.filter((u) => u._id !== id));

            // Refresh stats only
            await fetchStats();
        } catch (err) {
            console.error(err);
            alert("Failed to delete user");
        } finally {
            setDeletingId(null);
        }
    };

    /* ---------------- LOADING UI ---------------- */
    if (loading) {
        return (
            <Layout>
                <div className="text-center py-20 text-lg font-semibold">
                    Loading Dashboard...
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <h1 className="text-3xl font-bold mb-8">
                Admin Dashboard ⚙️
            </h1>

            {/* ERROR MESSAGE */}
            {error && (
                <div className="mb-6 p-4 bg-red-100 text-red-700 rounded">
                    {error}
                </div>
            )}

    /* ---------------- STATS CARDS ---------------- */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                <StatCard 
                    title="Total Users" 
                    value={stats?.users || 0} 
                    color="text-blue-600" 
                />
                <StatCard 
                    title="Total Teams" 
                    value={stats?.teams || 0} 
                    color="text-green-600" 
                />
                <StatCard 
                    title="Total Matches" 
                    value={stats?.matches || 0} 
                    color="text-purple-600" 
                />
                <StatCard
                    title="Fines Collected"
                    value={`₹${stats?.total_collected ?? 0}`}
                    color="text-red-600"
                />
            </div>

            {/* ---------------- USERS TABLE ---------------- */}
            <div className="bg-white p-6 rounded-xl shadow">
                <h2 className="text-2xl font-bold mb-4">
                    User Management
                </h2>

                {users.length === 0 ? (
                    <p className="text-gray-500 text-center py-10">
                        No users found.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="bg-gray-100 text-xs uppercase text-gray-600">
                                    <th className="px-5 py-3 text-left">Username</th>
                                    <th className="px-5 py-3 text-left">Email</th>
                                    <th className="px-5 py-3 text-left">Role</th>
                                    <th className="px-5 py-3 text-left">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {users.map((user) => (
                                    <tr key={user._id} className="border-b">
                                        <td className="px-5 py-4">{user.username}</td>
                                        <td className="px-5 py-4">{user.email}</td>

                                        {/* ROLE BADGE */}
                                        <td className="px-5 py-4">
                                            <span
                                                className={`px-3 py-1 text-xs font-semibold rounded-full
                                                ${user.role === "admin"
                                                        ? "bg-red-100 text-red-700"
                                                        : user.role === "leader"
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-gray-100 text-gray-700"
                                                    }`}
                                            >
                                                {user.role}
                                            </span>
                                        </td>

                                        {/* ACTIONS */}
                                        <td className="px-5 py-4">
                                            {user.role !== "admin" && (
                                                <button
                                                    disabled={deletingId === user._id}
                                                    onClick={() =>
                                                        handleDeleteUser(user._id)
                                                    }
                                                    className="text-red-600 hover:text-red-900 font-medium disabled:opacity-50"
                                                >
                                                    {deletingId === user._id
                                                        ? "Deleting..."
                                                        : "Delete"}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Layout>
    );
};

/* ---------------- REUSABLE STAT CARD ---------------- */
const StatCard = ({ title, value, color }) => (
    <div className="bg-white p-6 rounded-xl shadow hover:shadow-md transition">
        <h3 className="text-gray-600 font-semibold mb-2">{title}</h3>
        <p className={`text-4xl font-bold ${color}`}>
            {value ?? 0}
        </p>
    </div>
);

export default AdminDashboard;
