import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
    useMemo
} from "react";

import api from "../services/api";
import { toast } from "react-toastify";

/* =====================================================
   CONTEXT SETUP
===================================================== */

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);


/* =====================================================
   TOKEN HELPERS (PRO PRACTICE)
===================================================== */

const TOKEN_KEY = "token";

const setToken = (token) =>
    localStorage.setItem(TOKEN_KEY, token);

const removeToken = () =>
    localStorage.removeItem(TOKEN_KEY);

const getToken = () =>
    localStorage.getItem(TOKEN_KEY);


/* =====================================================
   AUTH PROVIDER
===================================================== */

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);


    /* ===============================
       LOAD USER ON APP START
    =============================== */
    const loadUser = useCallback(async () => {
        const token = getToken();

        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const { data } = await api.get("/auth/me");
            setUser(data.data);
        } catch (error) {
            removeToken();
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUser();
    }, [loadUser]);


    /* ===============================
       LOGIN
    =============================== */
    const login = useCallback(async (email, password) => {
        try {
            const { data } = await api.post("/auth/login", {
                email,
                password,
            });

            setToken(data.token);
            setUser(data.user);

            toast.success("Welcome back 👋");
            return { success: true };

        } catch (error) {
            const message =
                error.response?.data?.message ||
                "Login failed";

            toast.error(message);
            return { success: false, error: message };
        }
    }, []);


    /* ===============================
       REGISTER
    =============================== */
    const register = useCallback(async (userData) => {
        try {
            const { data } = await api.post(
                "/auth/register",
                userData
            );

            setToken(data.token);
            setUser(data.user);

            toast.success("Account created successfully 🎉");

            return { success: true };

        } catch (error) {
            const message =
                error.response?.data?.message ||
                "Registration failed";

            toast.error(message);
            return { success: false, error: message };
        }
    }, []);


    /* ===============================
       LOGOUT
    =============================== */
    const logout = useCallback(async () => {
        try {
            await api.post("/auth/logout"); // optional backend logout
        } catch (_) { }

        removeToken();
        setUser(null);

        toast.info("Logged out successfully");
    }, []);


    /* ===============================
       CONTEXT VALUE (OPTIMIZED)
    =============================== */
    const value = useMemo(
        () => ({
            user,
            loading,
            isAuthenticated: !!user,
            login,
            register,
            logout,
            refreshUser: loadUser
        }),
        [user, loading, login, register, logout, loadUser]
    );


    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
