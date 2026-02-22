import { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import Layout from "../components/Layout";

const AdminDashboard = () => {
    /* ---------------- STATE ---------------- */
    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionId, setActionId] = useState(null);

    /* ---------------- API HELPER (PRO PATTERN) ---------------- */
    const request = async (fn, fallbackMessage) => {
        try {
            setError("");
            return await fn();
        } catch (err) {
            console.error(err);
            setError(err?.response?.data?.error || fallbackMessage);
            throw err;
        }
    };

    /* ---------------- FETCH FUNCTIONS ---------------- */
    const fetchStats = useCallback(async () => {
        const { data } = await request(
            () => api.get("/admin/stats"),
            "Failed to load stats"
        );
        setStats(data.data);
    }, []);

    const fetchUsers = useCallback(async () => {
        const { data } = await request(
            () => api.get("/admin/users"),
            "Failed to load users"
        );
        // The API returns { success, message, data: { count, users } }
        setUsers(data.data?.users || data.data || []);
    }, []);

    /* ---------------- DASHBOARD REFRESH ---------------- */
    const refreshDashboard = useCallback(async () => {
        setLoading(true);
        await Promise.all([fetchStats(), fetchUsers()]);
        setLoading(false);
    }, [fetchStats, fetchUsers]);

    /* ---------------- INITIAL LOAD ---------------- */
    useEffect(() => {
        refreshDashboard();
    }, [refreshDashboard]);

    /* ---------------- DELETE USER ---------------- */
    const handleDeleteUser = useCallback(async (id) => {
        if (!window.confirm("Delete this user permanently?")) return;

        try {
            setActionId(id);

            await request(
                () => api.delete(`/admin/users/${id}`),
                "Failed to delete user"
            );

            // optimistic update
            setUsers(prev => prev.filter(u => u._id !== id));

            fetchStats();
        } finally {
            setActionId(null);
        }
    }, [fetchStats]);

    /* ---------------- CHANGE ROLE (NEW PRO FEATURE) ---------------- */
    const handleRoleChange = useCallback(async (id, role) => {
        try {
            setActionId(id);

            await request(
                () => api.patch(`/admin/users/${id}/role`, { role }),
                "Failed to update role"
            );

            setUsers(prev =>
                prev.map(u =>
                    u._id === id ? { ...u, role } : u
                )
            );
        } finally {
            setActionId(null);
        }
    }, []);

    /* ---------------- TOGGLE USER STATUS ---------------- */
    const handleToggleUserStatus = useCallback(async (id, active) => {
        try {
            setActionId(id);

            await request(
                () => api.patch(`/admin/users/${id}/toggle-status`),
                "Failed to update user status"
            );

            setUsers(prev =>
                prev.map(u =>
                    u._id === id ? { ...u, isActive: !active } : u
                )
            );
        } finally {
            setActionId(null);
        }
    }, []);

    /* ---------------- LOADING ---------------- */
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

            {error && (
                <div className="mb-6 p-4 bg-red-100 text-red-700 rounded">
                    {error}
                </div>
            )}

            {/* ---------------- STATS ---------------- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                <StatCard title="Total Users" value={stats?.users} />
                <StatCard title="Total Teams" value={stats?.teams} />
                <StatCard title="Total Matches" value={stats?.matches} />
                <StatCard title="Fines Collected" value={`₹${stats?.total_collected ?? 0}`} />
            </div>

            {/* ---------------- USERS TABLE ---------------- */}
            <div className="bg-white p-6 rounded-xl shadow">
                <h2 className="text-2xl font-bold mb-4">
                    User Management
                </h2>

                {users.length === 0 ? (
                    <EmptyState text="No users found." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead className="bg-gray-100 text-xs uppercase text-gray-600">
                                <tr>
                                    <th className="px-5 py-3 text-left">Username</th>
                                    <th className="px-5 py-3 text-left">Email</th>
                                    <th className="px-5 py-3 text-left">Role</th>
                                    <th className="px-5 py-3 text-left">Status</th>
                                    <th className="px-5 py-3 text-left">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {users.map(user => (
                                    <tr key={user._id} className="border-b">
                                        <td className="px-5 py-4">{user.username}</td>
                                        <td className="px-5 py-4">{user.email}</td>

                                        <td className="px-5 py-4">
                                            <RoleBadge role={user.role} />
                                        </td>

                                        <td className="px-5 py-4">
                                            {user.isActive ? "Active" : "Blocked"}
                                        </td>

                                        <td className="px-5 py-4 space-x-3">
                                            {user.role !== "admin" && (
                                                <>
                                                    <button
                                                        onClick={() =>
                                                            handleRoleChange(
                                                                user._id,
                                                                "leader"
                                                            )
                                                        }
                                                        className="text-blue-600"
                                                    >
                                                        Promote
                                                    </button>

                                                    <button
                                                        onClick={() =>
                                                            handleToggleUserStatus(
                                                                user._id,
                                                                user.isActive
                                                            )
                                                        }
                                                        className="text-yellow-600"
                                                    >
                                                        Toggle Status
                                                    </button>

                                                    <button
                                                        disabled={actionId === user._id}
                                                        onClick={() =>
                                                            handleDeleteUser(user._id)
                                                        }
                                                        className="text-red-600 disabled:opacity-50"
                                                    >
                                                        {actionId === user._id
                                                            ? "Working..."
                                                            : "Delete"}
                                                    </button>
                                                </>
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

/* ---------------- COMPONENTS ---------------- */

const StatCard = ({ title, value }) => (
    <div className="bg-white p-6 rounded-xl shadow hover:shadow-md transition">
        <h3 className="text-gray-600 font-semibold mb-2">{title}</h3>
        <p className="text-4xl font-bold">{value ?? 0}</p>
    </div>
);

const RoleBadge = ({ role }) => {
    const styles = {
        admin: "bg-red-100 text-red-700",
        leader: "bg-green-100 text-green-700",
        user: "bg-gray-100 text-gray-700",
    };

    return (
        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${styles[role]}`}>
            {role}
        </span>
    );
};

const EmptyState = ({ text }) => (
    <p className="text-gray-500 text-center py-10">{text}</p>
);

export default AdminDashboard;
