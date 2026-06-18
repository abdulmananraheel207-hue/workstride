// Export all API modules
export * from './authApi';
export * from './taskApi';
export * from './hierarchyApi';
export * from './dashboardApi';
export * from './notificationApi';
export { default as axiosInstance } from './axiosInstance';
export * from './apiConfig';

// Helper functions
export const handleApiError = (error) => {
    if (error.response) {
        return {
            message: error.response.data?.message || 'An error occurred',
            status: error.response.status,
            data: error.response.data
        };
    } else if (error.request) {
        return {
            message: 'Network error - please check your connection',
            status: 0,
            data: null
        };
    } else {
        return {
            message: error.message || 'An unexpected error occurred',
            status: 0,
            data: null
        };
    }
};

export const buildQueryString = (params) => {
    const query = new URLSearchParams();

    Object.keys(params).forEach(key => {
        const value = params[key];
        if (value !== null && value !== undefined && value !== '') {
            if (Array.isArray(value)) {
                value.forEach(v => query.append(key, v));
            } else {
                query.append(key, value);
            }
        }
    });

    return query.toString();
};

export const downloadFile = (data, filename, type = 'text/csv') => {
    const blob = new Blob([data], { type });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};