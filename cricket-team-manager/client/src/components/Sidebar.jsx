import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaUser, FaUsers, FaTable, FaMoneyBillWave, FaSignOutAlt, FaChartBar } from 'react-icons/fa';

const Sidebar = () => {
    const { user, logout } = useAuth();
    const location = useLocation();

    const isActive = (path) => location.pathname === path ? 'bg-blue-700' : '';

    return (
        <div className="flex flex-col w-64 h-screen px-4 py-8 bg-blue-800 text-white">
            <h2 className="text-2xl font-bold text-center mb-8">CricManager</h2>
            <div className="flex flex-col justify-between flex-1">
                <nav className="flex flex-col space-y-2">
                    <Link to="/dashboard" className={`flex items-center px-4 py-2 rounded hover:bg-blue-700 ${isActive('/dashboard')}`}>
                        <FaChartBar className="mr-3" /> Dashboard
                    </Link>

                    {user?.role === 'admin' && (
                        <Link to="/users" className={`flex items-center px-4 py-2 rounded hover:bg-blue-700 ${isActive('/users')}`}>
                            <FaUser className="mr-3" /> Users
                        </Link>
                    )}

                    {(user?.role === 'admin' || user?.role === 'leader') && (
                        <>
                            <Link to="/teams" className={`flex items-center px-4 py-2 rounded hover:bg-blue-700 ${isActive('/teams')}`}>
                                <FaUsers className="mr-3" /> Teams
                            </Link>
                            <Link to="/fines" className={`flex items-center px-4 py-2 rounded hover:bg-blue-700 ${isActive('/fines')}`}>
                                <FaMoneyBillWave className="mr-3" /> Fines
                            </Link>
                        </>
                    )}

                    <Link to="/matches" className={`flex items-center px-4 py-2 rounded hover:bg-blue-700 ${isActive('/matches')}`}>
                        <FaTable className="mr-3" /> Matches
                    </Link>

                    {user?.role === 'player' && (
                        <Link to="/my-fines" className={`flex items-center px-4 py-2 rounded hover:bg-blue-700 ${isActive('/my-fines')}`}>
                            <FaMoneyBillWave className="mr-3" /> My Fines
                        </Link>
                    )}
                </nav>
                <div>
                    <div className="flex items-center px-4 py-2 mb-4">
                        <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center mr-3">
                            {user?.username?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <p className="font-semibold">{user?.username}</p>
                            <p className="text-xs text-blue-300 capitalize">{user?.role}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="flex items-center w-full px-4 py-2 text-left rounded hover:bg-blue-700 text-red-300 hover:text-red-100"
                    >
                        <FaSignOutAlt className="mr-3" /> Logout
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
