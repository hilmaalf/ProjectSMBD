import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1', // Menggunakan proxy Vite yang sudah kita buat
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000,
});

// Otomatis tempelkan Token JWT jika user sudah login
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

export default api;
