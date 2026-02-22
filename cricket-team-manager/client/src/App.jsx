import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import LeaderDashboard from './pages/LeaderDashboard';
import PlayerDashboard from './pages/PlayerDashboard';
import Users from './pages/Users';
import Teams from './pages/Teams';
import Fines from './pages/Fines';
import Matches from './pages/Matches';
import Chat from './pages/Chat';
import Spinner from './components/Spinner';

// ---------------------------------------------
// Redirect user to proper dashboard based on role
// ---------------------------------------------
const DashboardRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) return <Spinner />; // Better UX

  if (!user) return <Navigate to="/login" replace />;

  switch (user.role) {
    case 'admin':
      return <Navigate to="/admin/dashboard" replace />;
    case 'leader':
      return <Navigate to="/leader/dashboard" replace />;
    case 'player':
      return <Navigate to="/player/dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

// ---------------------------------------------
// Main App
// ---------------------------------------------
function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastContainer position="top-right" autoClose={3000} />
        <Routes>

          {/* ---------------- PUBLIC ROUTES ---------------- */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* ---------------- DASHBOARD REDIRECT ---------------- */}
          <Route path="/dashboard" element={<DashboardRedirect />} />

          {/* ---------------- ADMIN ROUTES ---------------- */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/users" element={<Users />} />
          </Route>

          {/* ---------------- LEADER ROUTES ---------------- */}
          <Route element={<ProtectedRoute allowedRoles={['leader']} />}>
            <Route path="/leader/dashboard" element={<LeaderDashboard />} />
          </Route>

          {/* ---------------- PLAYER ROUTES ---------------- */}
          <Route element={<ProtectedRoute allowedRoles={['player']} />}>
            <Route path="/player/dashboard" element={<PlayerDashboard />} />
          </Route>

          {/* ---------------- SHARED ADMIN + LEADER ---------------- */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'leader']} />}>
            <Route path="/fines" element={<Fines />} />
          </Route>

          {/* ---------------- TEAMS: ALL ROLES (players can browse & join) ---------------- */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'leader', 'player']} />}>
            <Route path="/teams" element={<Teams />} />
          </Route>

          {/* ---------------- SHARED ALL ROLES ---------------- */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'leader', 'player']} />}>
            <Route path="/matches" element={<Matches />} />
            <Route path="/chat" element={<Chat />} />
          </Route>

          {/* ---------------- FALLBACK ROUTE ---------------- */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />

        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
