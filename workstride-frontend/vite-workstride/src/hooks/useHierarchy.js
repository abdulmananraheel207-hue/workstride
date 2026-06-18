import { useState, useCallback, useEffect } from 'react';
import {
    getHierarchyTree,
    addMember,
    updateMember,
    deleteMember,
    getHierarchyStats
} from '../api/hierarchyApi';
import { toast } from 'react-toastify';

export const useHierarchy = () => {
    const [hierarchy, setHierarchy] = useState([]);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState(null);

    // Load hierarchy tree
    const loadHierarchy = useCallback(async () => {
        try {
            setLoading(true);
            const response = await getHierarchyTree();
            setHierarchy(response.data);
        } catch (error) {
            toast.error('Failed to load team hierarchy');
            console.error('Load hierarchy error:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Load hierarchy statistics
    const loadStats = useCallback(async () => {
        try {
            const response = await getHierarchyStats();
            setStats(response.data);
        } catch (error) {
            console.error('Load hierarchy stats error:', error);
        }
    }, []);

    // Add new member
    const addNewMember = useCallback(async (memberData) => {
        try {
            const response = await addMember(memberData);
            toast.success('Team member added successfully!');
            loadHierarchy(); // Refresh hierarchy
            loadStats(); // Refresh stats
            return response.data;
        } catch (error) {
            toast.error('Failed to add team member');
            throw error;
        }
    }, [loadHierarchy, loadStats]);

    // Update existing member
    const updateExistingMember = useCallback(async (userId, updates) => {
        try {
            const response = await updateMember(userId, updates);
            toast.success('Team member updated successfully!');
            loadHierarchy(); // Refresh hierarchy
            return response.data;
        } catch (error) {
            toast.error('Failed to update team member');
            throw error;
        }
    }, [loadHierarchy]);

    // Delete member
    const deleteExistingMember = useCallback(async (userId) => {
        try {
            await deleteMember(userId);
            toast.success('Team member removed successfully!');
            loadHierarchy(); // Refresh hierarchy
            loadStats(); // Refresh stats
        } catch (error) {
            toast.error('Failed to remove team member');
            throw error;
        }
    }, [loadHierarchy, loadStats]);

    // Load data on mount
    useEffect(() => {
        loadHierarchy();
        loadStats();
    }, [loadHierarchy, loadStats]);

    return {
        hierarchy,
        loading,
        stats,
        addNewMember,
        updateExistingMember,
        deleteExistingMember,
        refreshHierarchy: loadHierarchy,
        refreshStats: loadStats
    };
};