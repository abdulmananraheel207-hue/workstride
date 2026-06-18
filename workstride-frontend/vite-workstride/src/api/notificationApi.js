import axiosInstance from './axiosInstance';

export const getNotifications = () => {
    return axiosInstance.get('/notifications'); // Remove /api
};

export const getUnreadCount = () => {
    return axiosInstance.get('/notifications/unread-count'); // Remove /api
};

export const markAsRead = (notificationId) => {
    return axiosInstance.patch(`/notifications/${notificationId}/read`); // Remove /api
};

export const markAllAsRead = () => {
    return axiosInstance.patch('/notifications/mark-all-read'); // Remove /api
};