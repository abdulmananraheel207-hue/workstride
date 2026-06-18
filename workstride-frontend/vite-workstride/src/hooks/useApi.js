import { useState, useCallback } from 'react';
import { toast } from 'react-toastify';

// Generic API hook for handling API calls
export const useApi = (apiFunction, dependencies = []) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const execute = useCallback(async (...params) => {
        try {
            setLoading(true);
            setError(null);
            const response = await apiFunction(...params);
            setData(response.data);
            return response.data;
        } catch (err) {
            setError(err);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [dependencies]);

    return {
        data,
        loading,
        error,
        execute,
        setData
    };
};

// Hook for paginated data
export const usePaginatedApi = (apiFunction, initialParams = {}) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [page, setPage] = useState(1);
    const [params, setParams] = useState(initialParams);

    const loadData = useCallback(async (resetData = false) => {
        try {
            setLoading(true);
            setError(null);

            const currentPage = resetData ? 1 : page;
            const response = await apiFunction({
                ...params,
                page: currentPage,
                limit: 10
            });

            const newData = response.data.data || response.data;

            if (resetData) {
                setData(newData);
                setPage(2);
            } else {
                setData(prevData => [...prevData, ...newData]);
                setPage(prevPage => prevPage + 1);
            }

            setHasMore(newData.length >= 10);
        } catch (err) {
            setError(err);
            toast.error('Failed to load data');
        } finally {
            setLoading(false);
        }
    }, [apiFunction, params, page]);

    const refresh = useCallback(() => {
        setPage(1);
        loadData(true);
    }, [loadData]);

    const updateParams = useCallback((newParams) => {
        setParams(newParams);
        setPage(1);
    }, []);

    return {
        data,
        loading,
        error,
        hasMore,
        loadData,
        refresh,
        updateParams
    };
};

// Hook for form submissions
export const useFormSubmit = (submitFunction, onSuccess, onError) => {
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const submit = useCallback(async (formData) => {
        try {
            setLoading(true);
            setErrors({});

            const response = await submitFunction(formData);

            if (onSuccess) {
                onSuccess(response.data);
            }

            return response.data;
        } catch (error) {
            const errorData = error.response?.data;

            if (errorData?.errors) {
                setErrors(errorData.errors);
            }

            if (onError) {
                onError(error);
            } else {
                toast.error(errorData?.message || 'An error occurred');
            }

            throw error;
        } finally {
            setLoading(false);
        }
    }, [submitFunction, onSuccess, onError]);

    return {
        submit,
        loading,
        errors,
        setErrors
    };
};