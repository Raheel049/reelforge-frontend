import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
    withCredentials: true,
    headers: {
        "Content-Type": "application/json"
    }
})

// Jin routes par refresh nahi karna (warna loop ban jayega)
const skipRefresh = [
    '/auth/login',
    '/auth/signup',
    '/auth/refresh-token',
    '/auth/logout',
    '/auth/verify-otp',
    '/auth/resend-otp',
    '/auth/forget-password',
    '/auth/change-password',
    '/auth/google',
    '/auth/github',
];

let isRefreshing = false;
let waiters = [];

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const original = error.config;
        const url = original?.url || '';
        const status = error.response?.status;

        // 401 nahi, ya pehle retry ho chuki, ya auth route hai -> seedha error wapas
        if (status !== 401 || !original || original._retry || skipRefresh.some((p) => url.startsWith(p))) {
            return Promise.reject(error);
        }

        original._retry = true;

        // Agar refresh pehle se chal raha hai to usi ka intezar karo
        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                waiters.push({ resolve, reject, original });
            });
        }

        isRefreshing = true;
        try {
            await api.post('/auth/refresh-token');
            const pending = waiters;
            waiters = [];
            pending.forEach((w) => w.resolve(api(w.original)));
            return api(original);
        } catch (refreshError) {
            const pending = waiters;
            waiters = [];
            pending.forEach((w) => w.reject(refreshError));
            // Refresh fail = session khatam. Login page par bhejo.
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
            return Promise.reject(refreshError);
        } finally {
            isRefreshing = false;
        }
    }
);

export default api
