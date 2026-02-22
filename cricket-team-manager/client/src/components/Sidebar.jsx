import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaUser, FaUsers, FaTable, FaMoneyBillWave, FaSignOutAlt, FaChartBar, FaComments } from 'react-icons/fa';

// ---------------------------------------------
// Reusable menu item component
// ---------------------------------------------
const MenuItem = ({ to, icon: Icon, label, isActive }) => (
    <Link
        to={to}
        className={`flex items-center px-4 py-2 rounded transition-colors duration-200 hover:bg-blue-700 ${isActive ? 'bg-blue-700' : ''
            }`}
    >
        <Icon className="mr-3" />
        {label}
    </Link>
);

// ---------------------------------------------
// Sidebar Component
// ---------------------------------------------
const Sidebar = () => {
    const { user, logout } = useAuth();
    const location = useLocation();

    // Check if the current path matches or starts with the given path
    const isActive = (path) =>
        location.pathname === path || location.pathname.startsWith(path + '/');

    // Menu configuration based on roles
    const menuConfig = [
        { to: '/dashboard', icon: FaChartBar, label: 'Dashboard', roles: ['admin', 'leader', 'player'] },
        { to: '/users', icon: FaUser, label: 'Users', roles: ['admin'] },
        { to: '/teams', icon: FaUsers, label: 'Teams', roles: ['admin', 'leader', 'player'] },
        { to: '/fines', icon: FaMoneyBillWave, label: 'Fines', roles: ['admin', 'leader'] },
        { to: '/matches', icon: FaTable, label: 'Matches', roles: ['admin', 'leader', 'player'] },
        { to: '/chat', icon: FaComments, label: 'Chat', roles: ['admin', 'leader', 'player'] },
    ];

    return (
        <div className="flex flex-col w-64 h-screen px-4 py-8 bg-blue-800 text-white shadow-lg">
            {/* Brand / Logo */}
            <h2 className="text-2xl font-bold text-center mb-8 tracking-wider">CricManager</h2>

            {/* Menu */}
            <div className="flex flex-col justify-between flex-1">
                <nav className="flex flex-col space-y-2">
                    {menuConfig
                        .filter((item) => item.roles.includes(user?.role))
                        .map((item) => (
                            <MenuItem
                                key={item.to}
                                to={item.to}
                                icon={item.icon}
                                label={item.label}
                                isActive={isActive(item.to)}
                            />
                        ))}
                </nav>

                {/* User Info & Logout */}
                <div>
                    <div className="flex items-center px-4 py-2 mb-4 bg-blue-700 rounded">
                        <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center mr-3 font-bold uppercase text-white">
                            {user?.username?.charAt(0)}
                        </div>
                        <div className="overflow-hidden">
                            <p className="font-semibold truncate">{user?.username}</p>
                            <p className="text-xs text-blue-300 capitalize truncate">{user?.role}</p>
                        </div>
                    </div>

                    <button
                        onClick={logout}
                        className="flex items-center w-full px-4 py-2 text-left rounded hover:bg-blue-700 text-red-300 hover:text-red-100 transition-colors duration-200"
                    >
                        <FaSignOutAlt className="mr-3" /> Logout
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
