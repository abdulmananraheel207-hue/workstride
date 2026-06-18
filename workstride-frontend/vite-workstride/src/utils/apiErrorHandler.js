import { toast } from 'react-toastify';

export const handleApiError = (error, customMessage = null) => {
    console.error('API Error:', error);

    if (error.response) {
        const { status, data } = error.response;

        switch (status) {
            case 400:
                toast.error(customMessage || data?.message || 'Invalid request');
                break;
            case 401:
                toast.error('Your session has expired. Please login again.');
                // Redirect to login will be handled by axios interceptor
                break;
            case 403:
                toast.error('Access denied. You don\'t have permission to perform this action.');
                break;
            case 404:
                toast.error(customMessage || 'Resource not found');
                break;
            case 422:
                if (data?.errors && typeof data.errors === 'object') {
                    // Handle validation errors
                    Object.keys(data.errors).forEach(field => {
                        const fieldErrors = data.errors[field];
                        if (Array.isArray(fieldErrors)) {
                            fieldErrors.forEach(error => toast.error(`${field}: ${error}`));
                        } else {
                            toast.error(`${field}: ${fieldErrors}`);
                        }
                    });
                } else {
                    toast.error(data?.message || 'Validation error');
                }
                break;
            case 429:
                toast.error('Too many requests. Please wait a moment and try again.');
                break;
            case 500:
                toast.error('Server error. Please try again later.');
                break;
            default:
                toast.error(customMessage || data?.message || 'An error occurred');
        }
    } else if (error.request) {
        toast.error('Network error. Please check your connection.');
    } else {
        toast.error(customMessage || 'An unexpected error occurred');
    }
};

export const extractErrorMessage = (error) => {
    if (error.response?.data?.message) {
        return error.response.data.message;
    }
    if (error.response?.data?.error) {
        return error.response.data.error;
    }
    if (error.message) {
        return error.message;
    }
    return 'An unknown error occurred';
};

export const isNetworkError = (error) => {
    return !error.response && error.request;
};

export const isValidationError = (error) => {
    return error.response?.status === 422;
};

export const getValidationErrors = (error) => {
    if (isValidationError(error)) {
        return error.response.data.errors || {};
    }
    return {};
};