import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner'; // Reusable loading spinner

/**
 * ProtectedRoute Component
 * Protects routes based on authentication and roles
 *
 * @param {ReactNode} children - Components to render if authorized
 * @param {Array} roles - Allowed roles (optional)
 * @param {string} redirect - Custom path for unauthorized access (default: /dashboard)
 */
const ProtectedRoute = ({ children, allowedRoles, redirect = '/dashboard' }) => {
    const { user, loading } = useAuth();

    // Show spinner while auth state is loading
    if (loading) return <Spinner />;

    // Redirect if user not logged in
    if (!user) return <Navigate to="/login" replace />;

    // Redirect if user role is not allowed
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        console.warn(`Unauthorized access attempt by role: ${user.role}`);
        return <Navigate to={redirect} replace />;
    }

    // Authorized
    return children;
};

export default ProtectedRoute;
