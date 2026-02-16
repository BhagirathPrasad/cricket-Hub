import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import LeaderDashboard from './pages/LeaderDashboard';
import PlayerDashboard from './pages/PlayerDashboard';
import Users from './pages/Users';
import Teams from './pages/Teams';
import Fines from './pages/Fines';
import Matches from './pages/Matches';
import PrivateRoute from './components/PrivateRoute';

// Component to handle redirection based on role
const DashboardRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) return <div>Loading...</div>;

  if (!user) return <Navigate to="/login" />;

  if (user.role === 'admin') return <Navigate to="/admin/dashboard" />;
  if (user.role === 'leader') return <Navigate to="/leader/dashboard" />;
  return <Navigate to="/player/dashboard" />;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastContainer />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard" element={<DashboardRedirect />} />

          <Route path="/admin/dashboard" element={
            <PrivateRoute roles={['admin']}>
              <AdminDashboard />
            </PrivateRoute>
          } />

          <Route path="/leader/dashboard" element={
            <PrivateRoute roles={['leader']}>
              <LeaderDashboard />
            </PrivateRoute>
          } />

          <Route path="/player/dashboard" element={
            <PrivateRoute roles={['player']}>
              <PlayerDashboard />
            </PrivateRoute>
          } />

          <Route path="/users" element={
            <PrivateRoute roles={['admin']}>
              <Users />
            </PrivateRoute>
          } />

          <Route path="/teams" element={
            <PrivateRoute roles={['admin', 'leader', 'player']}>
              <Teams />
            </PrivateRoute>
          } />

          <Route path="/fines" element={
            <PrivateRoute roles={['admin', 'leader']}>
              <Fines />
            </PrivateRoute>
          } />

          <Route path="/matches" element={
            <PrivateRoute roles={['admin', 'leader', 'player']}>
              <Matches />
            </PrivateRoute>
          } />

          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
