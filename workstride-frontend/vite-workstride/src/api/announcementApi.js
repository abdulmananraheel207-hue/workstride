import axiosInstance from "./axiosInstance";

export const getAnnouncements = async () => {
    try {
        const response = await axiosInstance.get('/announcements');
        return response;
    } catch (error) {
        console.error('Error fetching announcements:', error);
        throw error;
    }
};

export const createAnnouncement = async (announcementData) => {
    try {
        const response = await axiosInstance.post('/announcements', announcementData);
        return response;
    } catch (error) {
        console.error('Error creating announcement:', error);
        throw error;
    }
};

export const deleteAnnouncement = async (announcementId) => {
    try {
        const response = await axiosInstance.delete(`/announcements/${announcementId}`);
        return response;
    } catch (error) {
        console.error('Error deleting announcement:', error);
        throw error;
    }
};

export const markAsRead = async (announcementId) => {
    try {
        const response = await axiosInstance.post(`/announcements/${announcementId}/read`);
        return response;
    } catch (error) {
        console.error('Error marking announcement as read:', error);
        throw error;
    }
};