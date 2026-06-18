import axiosInstance from "./axiosInstance";

// Get messages for a department
export const getChatMessages = async (department) => {
    const response = await axiosInstance.get(`/chat/messages?department=${department}`);
    return response;
};

// Send a new message
export const sendChatMessage = async (messageData) => {
    const response = await axiosInstance.post("/chat/messages", messageData);
    return response;
};

// Get user's allowed departments (for CEO it returns all)
export const getUserChatDepartments = async () => {
    const response = await axiosInstance.get("/chat/departments");
    return response;
};

// Get unread message count
export const getUnreadCount = async () => {
    const response = await axiosInstance.get("/chat/unread-count");
    return response;
};

// Mark messages as read
export const markMessagesAsRead = async (department) => {
    const response = await axiosInstance.post("/chat/mark-read", { department });
    return response;
};

// Get all users for private messaging
export const getUsers = async () => {
    const response = await axiosInstance.get("/chat/users");
    return response;
};

// Get private messages between two users
export const getPrivateMessages = async (userId) => {
    const response = await axiosInstance.get(`/chat/private-messages?userId=${userId}`);
    return response;
};

// Send private message
export const sendPrivateMessage = async (messageData) => {
    const response = await axiosInstance.post("/chat/private-messages", messageData);
    return response;
};