const API_URL = "http://localhost:5000/api";

let refreshPromise = null;

// ==========================================
// REFRESH ACCESS TOKEN
// ==========================================

const refreshAccessToken = async () => {
    if (!refreshPromise) {
        refreshPromise = fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            credentials: "include"
        })
            .then((response) => response.ok)
            .catch(() => false)
            .finally(() => {
                refreshPromise = null;
            });
    }

    return refreshPromise;
};


// ==========================================
// MAIN API REQUEST FUNCTION
// ==========================================

const request = async (endpoint, options = {}, retry = true) => {
    const headers = {
        ...options.headers
    };

    // Do not manually set Content-Type for FormData.
    // The browser must generate its multipart boundary.
    if (
        options.body &&
        !(options.body instanceof FormData)
    ) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
        credentials: "include"
    });

    const isAuthEndpoint = [
        "/auth/login",
        "/auth/register",
        "/auth/refresh",
        "/auth/logout",
        "/auth/forgot-password",
        "/auth/reset-password"
    ].includes(endpoint);

    // Attempt one session refresh for protected requests.
    if (response.status === 401 && retry && !isAuthEndpoint) {
        const refreshed = await refreshAccessToken();

        if (refreshed) {
            return request(endpoint, options, false);
        }
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(
            data.message || "Something went wrong"
        );

        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
};


// ==========================================
// AUTHENTICATION API
// ==========================================

export const authAPI = {
    register: (userData) =>
        request("/auth/register", {
            method: "POST",
            body: JSON.stringify(userData)
        }),

    login: (credentials) =>
        request("/auth/login", {
            method: "POST",
            body: JSON.stringify(credentials)
        }),

    getMe: () =>
        request("/auth/me"),

    logout: () =>
        request("/auth/logout", {
            method: "POST"
        }),

    forgotPassword: (email) =>
        request("/auth/forgot-password", {
            method: "POST",
            body: JSON.stringify({ email })
        }),

    resetPassword: (token, password) =>
        request("/auth/reset-password", {
            method: "POST",
            body: JSON.stringify({ token, password })
        })
};


// ==========================================
// PROFILE API
// ==========================================

export const profileAPI = {
    getProfile: () =>
        request("/profile"),

    updateProfile: (profileData) =>
        request("/profile", {
            method: "PATCH",
            body: JSON.stringify(profileData)
        }),

    uploadAvatar: (file) => {
        const formData = new FormData();

        formData.append("avatar", file);

        return request("/profile/avatar", {
            method: "POST",
            body: formData
        });
    },

    removeAvatar: () =>
        request("/profile/avatar", {
            method: "DELETE"
        })
};


// ==========================================
// TODO API
// ==========================================

export const todoAPI = {
    getAll: () =>
        request("/todos"),

    create: (title) =>
        request("/todos", {
            method: "POST",
            body: JSON.stringify({ title })
        }),

    update: (id, updates) =>
        request(`/todos/${id}`, {
            method: "PUT",
            body: JSON.stringify(updates)
        }),

    delete: (id) =>
        request(`/todos/${id}`, {
            method: "DELETE"
        })
};


// ==========================================
// IMAGE URL HELPER
// ==========================================

export const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return "";

    if (avatarUrl.startsWith("http://") ||
        avatarUrl.startsWith("https://")) {
        return avatarUrl;
    }

    return `http://localhost:5000${avatarUrl}`;
};