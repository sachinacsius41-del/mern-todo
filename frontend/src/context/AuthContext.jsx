import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback
} from "react";

import { authAPI } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // ======================================
    // CHECK CURRENT LOGIN SESSION
    // ======================================

    const checkAuth = useCallback(async () => {
        try {
            const data = await authAPI.getMe();
            setUser(data.user || null);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    // ======================================
    // REGISTER
    // ======================================

    const register = async (userData) => {
        return authAPI.register(userData);
    };

    // ======================================
    // LOGIN
    // ======================================

    const login = async (credentials) => {
        const data = await authAPI.login(credentials);

        if (data.user) {
            setUser(data.user);
        } else {
            await checkAuth();
        }

        return data;
    };

    // ======================================
    // LOGOUT
    // ======================================

    const logout = async () => {
        try {
            await authAPI.logout();
        } finally {
            setUser(null);
        }
    };

    // ======================================
    // UPDATE USER IN CONTEXT
    // ======================================

    const updateUser = (updatedUser) => {
        setUser((currentUser) => ({
            ...currentUser,
            ...updatedUser
        }));
    };

    const value = {
        user,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        checkAuth,
        updateUser
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
};