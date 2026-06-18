import axios from "axios";
import { toast } from 'react-toastify';

const axiosInstance = axios.create({
    baseURL: "http://localhost:5000/api",
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    }
});

// Request interceptor
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        console.error('Request error:', error);
        return Promise.reject(error);
    }
);

// Response interceptor
axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        console.error('Response error:', error);

        if (error.code === 'ECONNABORTED') {
            toast.error('Request timeout. Please try again.');
        } else if (!error.response) {
            toast.error('Network error. Please check your connection.');
        } else {
            const { status, data } = error.response;

            switch (status) {
                case 401:
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
                        toast.error('Your session has expired. Please login again.');
                        window.location.href = '/login';
                    }
                    break;
                case 403:
                    toast.error('Access denied. You don\'t have permission to perform this action.');
                    break;
                case 404:
                    toast.error('Resource not found.');
                    break;
                case 400:
                    toast.error(data?.error || 'Bad request.');
                    break;
                case 500:
                    toast.error('Server error. Please try again later.');
                    break;
                default:
                    toast.error(data?.error || 'An error occurred. Please try again.');
            }
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;