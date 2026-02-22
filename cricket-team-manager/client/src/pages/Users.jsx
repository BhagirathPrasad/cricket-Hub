import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api";
import Layout from "../components/Layout";

const Users = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");

    // ================= FETCH USERS =================
    const fetchUsers = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const res = await api.get('/admin/users');
            setUsers(res.data.data?.users || res.data.data || []);
        } catch (err) {
            console.error("Fetch Users Error:", err);
            setError("Unable to load users. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    // ================= DELETE USER =================
    const handleDeleteUser = useCallback(async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this user?"
        );
        if (!confirmDelete) return;

        // backup for rollback
        const previousUsers = users;

        // optimistic UI update
        setUsers(prev => prev.filter(user => user._id !== id));

        try {
            await api.delete(`/admin/users/${id}`);
        } catch (err) {
            console.error("Delete Error:", err);
            setUsers(previousUsers); // rollback
            alert("Delete failed. Restored previous data.");
        }
    }, [users]);

    // ================= REFRESH USERS (NEW FUNCTION) =================
    const handleRefresh = () => {
        fetchUsers();
    };

    // ================= SEARCH FILTER (NEW FUNCTION) =================
    const filteredUsers = useMemo(() => {
        return users.filter(user =>
            user.username.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase())
        );
    }, [users, search]);

    // ================= ROLE STYLE =================
    const getRoleStyle = (role) => {
        const styles = {
            admin: "bg-red-100 text-red-800",
            leader: "bg-green-100 text-green-800",
            player: "bg-blue-100 text-blue-800",
        };

        return styles[role] || "bg-gray-100 text-gray-800";
    };

    // ================= UI STATES =================
    if (loading)
        return (
            <Layout>
                <p className="text-center py-10">Loading users...</p>
            </Layout>
        );

    if (error)
        return (
            <Layout>
                <p className="text-center text-red-500 py-10">{error}</p>
            </Layout>
        );

    return (
        <Layout>
            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
                <h1 className="text-3xl font-bold">User Management</h1>

                <div className="flex gap-3">
                    {/* SEARCH */}
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="border px-3 py-2 rounded focus:ring-2 focus:ring-indigo-400 outline-none"
                    />

                    {/* REFRESH BUTTON */}
                    <button
                        onClick={handleRefresh}
                        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 transition"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {/* TABLE */}
            <div className="bg-white p-6 rounded-lg shadow">
                {filteredUsers.length === 0 ? (
                    <p className="text-center text-gray-500">
                        No users found.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="bg-gray-100 text-gray-600 text-xs uppercase">
                                    <th className="px-5 py-3 text-left">Username</th>
                                    <th className="px-5 py-3 text-left">Email</th>
                                    <th className="px-5 py-3 text-left">Role</th>
                                    <th className="px-5 py-3 text-left">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredUsers.map((user) => (
                                    <tr
                                        key={user._id}
                                        className="border-b hover:bg-gray-50 transition"
                                    >
                                        <td className="px-5 py-4 font-medium">
                                            {user.username}
                                        </td>

                                        <td className="px-5 py-4">
                                            {user.email}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`px-3 py-1 text-xs font-semibold rounded-full ${getRoleStyle(
                                                    user.role
                                                )}`}
                                            >
                                                {user.role}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            {user.role !== "admin" && (
                                                <button
                                                    onClick={() =>
                                                        handleDeleteUser(user._id)
                                                    }
                                                    className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition"
                                                >
                                                    Delete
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

export default Users;
