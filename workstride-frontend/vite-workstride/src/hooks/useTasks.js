import { useState, useCallback, useEffect } from 'react';
import {
    getTasks,
    createTask,
    updateTask,
    deleteTask,
    getTaskStats
} from '../api/taskApi';
import { toast } from 'react-toastify';

export const useTasks = () => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState(null);
    const [filters, setFilters] = useState({
        status: 'all',
        priority: 'all',
        assigned_to: 'all'
    });

    // Load tasks
    const loadTasks = useCallback(async () => {
        try {
            setLoading(true);
            const filterParams = {};

            Object.keys(filters).forEach(key => {
                if (filters[key] !== 'all') {
                    filterParams[key] = filters[key];
                }
            });

            const response = await getTasks(filterParams);
            setTasks(response.data);
        } catch (error) {
            toast.error('Failed to load tasks');
            console.error('Load tasks error:', error);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    // Load task statistics
    const loadStats = useCallback(async () => {
        try {
            const response = await getTaskStats();
            setStats(response.data);
        } catch (error) {
            console.error('Load stats error:', error);
        }
    }, []);

    // Create new task
    const createNewTask = useCallback(async (taskData) => {
        try {
            const response = await createTask(taskData);
            setTasks(prevTasks => [response.data, ...prevTasks]);
            toast.success('Task created successfully!');
            loadStats(); // Refresh stats
            return response.data;
        } catch (error) {
            toast.error('Failed to create task');
            throw error;
        }
    }, [loadStats]);

    // Update existing task
    const updateExistingTask = useCallback(async (taskId, updates) => {
        try {
            const response = await updateTask(taskId, updates);
            setTasks(prevTasks =>
                prevTasks.map(task =>
                    task.task_id === taskId ? { ...task, ...response.data } : task
                )
            );
            toast.success('Task updated successfully!');
            loadStats(); // Refresh stats
            return response.data;
        } catch (error) {
            toast.error('Failed to update task');
            throw error;
        }
    }, [loadStats]);

    // Delete task
    const deleteExistingTask = useCallback(async (taskId) => {
        try {
            await deleteTask(taskId);
            setTasks(prevTasks =>
                prevTasks.filter(task => task.task_id !== taskId)
            );
            toast.success('Task deleted successfully!');
            loadStats(); // Refresh stats
        } catch (error) {
            toast.error('Failed to delete task');
            throw error;
        }
    }, [loadStats]);

    // Update filters
    const updateFilters = useCallback((newFilters) => {
        setFilters(prevFilters => ({ ...prevFilters, ...newFilters }));
    }, []);

    // Load data on mount and filter changes
    useEffect(() => {
        loadTasks();
    }, [loadTasks]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    return {
        tasks,
        loading,
        stats,
        filters,
        createNewTask,
        updateExistingTask,
        deleteExistingTask,
        updateFilters,
        refreshTasks: loadTasks,
        refreshStats: loadStats
    };
};