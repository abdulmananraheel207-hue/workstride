import axiosInstance from "./axiosInstance";

// Dashboard endpoints
const DASHBOARD_ENDPOINTS = {
    STATS: "/dashboard/stats",
    RECENT_ACTIVITIES: "/dashboard/activities",
    NOTIFICATIONS: "/dashboard/notifications",
    QUICK_STATS: "/dashboard/quick-stats",
    TEAM_PERFORMANCE: "/dashboard/team-performance",
    UPCOMING_DEADLINES: "/dashboard/deadlines",
    // Department-based charts
    DEPARTMENT_MEMBERS: "/dashboard/department-members",
    DEPARTMENT_TASKS: "/dashboard/department-tasks",
    MY_DEPARTMENT_MEMBERS: "/dashboard/my-department-members",
    DEPARTMENT_TASKS_STATUS: "/dashboard/department-tasks-status",
    EMPLOYEE_TASKS_STATUS: "/dashboard/employee-tasks-status"
};

// Get dashboard statistics
export const getDashboardStats = async () => {
    try {
        const response = await axiosInstance.get(DASHBOARD_ENDPOINTS.STATS);
        return response;
    } catch (error) {
        throw error;
    }
};

// Get notifications
export const getNotifications = async (unreadOnly = false) => {
    try {
        const url = unreadOnly
            ? `${DASHBOARD_ENDPOINTS.NOTIFICATIONS}?unread_only=true`
            : DASHBOARD_ENDPOINTS.NOTIFICATIONS;
        const response = await axiosInstance.get(url);
        return response;
    } catch (error) {
        throw error;
    }
};

// Get quick statistics
export const getQuickStats = async () => {
    try {
        const response = await axiosInstance.get(DASHBOARD_ENDPOINTS.QUICK_STATS);
        return response;
    } catch (error) {
        throw error;
    }
};

// Get team performance data
export const getTeamPerformance = async (period = '30days') => {
    try {
        const response = await axiosInstance.get(
            `${DASHBOARD_ENDPOINTS.TEAM_PERFORMANCE}?period=${period}`
        );
        return response;
    } catch (error) {
        throw error;
    }
};

// Get upcoming deadlines
export const getUpcomingDeadlines = async (days = 7) => {
    try {
        const response = await axiosInstance.get(
            `${DASHBOARD_ENDPOINTS.UPCOMING_DEADLINES}?days=${days}`
        );
        return response;
    } catch (error) {
        throw error;
    }
};

// Mark notification as read
export const markNotificationAsRead = async (notificationId) => {
    try {
        const response = await axiosInstance.put(
            `${DASHBOARD_ENDPOINTS.NOTIFICATIONS}/${notificationId}/read`
        );
        return response;
    } catch (error) {
        throw error;
    }
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
    try {
        const response = await axiosInstance.put(
            `${DASHBOARD_ENDPOINTS.NOTIFICATIONS}/read-all`
        );
        return response;
    } catch (error) {
        throw error;
    }
};

// Department-based stats for CEO
export const getDepartmentMembers = async () => {
    const response = await axiosInstance.get(DASHBOARD_ENDPOINTS.DEPARTMENT_MEMBERS);
    return response;
};

export const getDepartmentTasks = async () => {
    const response = await axiosInstance.get(DASHBOARD_ENDPOINTS.DEPARTMENT_TASKS);
    return response;
};

// Department-based stats for HOD/Manager
export const getMyDepartmentMembers = async () => {
    const response = await axiosInstance.get(DASHBOARD_ENDPOINTS.MY_DEPARTMENT_MEMBERS);
    return response;
};

export const getDepartmentTasksStatus = async () => {
    const response = await axiosInstance.get(DASHBOARD_ENDPOINTS.DEPARTMENT_TASKS_STATUS);
    return response;
};

// Employee task status
export const getEmployeeTasksStatus = async () => {
    const response = await axiosInstance.get(DASHBOARD_ENDPOINTS.EMPLOYEE_TASKS_STATUS);
    return response;
};