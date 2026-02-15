import { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import Layout from "../components/Layout";

const Users = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // ================= FETCH USERS =================
    const fetchUsers = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const res = await api.get("/admin/users");
            setUsers(res?.data?.data || []);
        } catch (err) {
            console.error("Fetch Users Error:", err);
            setError("Failed to load users");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    // ================= DELETE USER =================
    const handleDeleteUser = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this user?"
        );

        if (!confirmDelete) return;

        try {
            // Optimistic UI update
            setUsers((prev) => prev.filter((user) => user._id !== id));

            await api.delete(`/admin/users/${id}`);
        } catch (err) {
            console.error("Delete Error:", err);
            alert("Failed to delete user");
            fetchUsers(); // rollback if failed
        }
    };

    // ================= ROLE STYLE =================
    const getRoleStyle = (role) => {
        switch (role) {
            case "admin":
                return "bg-red-100 text-red-800";
            case "leader":
                return "bg-green-100 text-green-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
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
            <h1 className="text-3xl font-bold mb-8">User Management</h1>

            <div className="bg-white p-6 rounded-lg shadow">
                {users.length === 0 ? (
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
                                {users.map((user) => (
                                    <tr
                                        key={user._id}
                                        className="border-b hover:bg-gray-50 transition"
                                    >
                                        <td className="px-5 py-4">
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
