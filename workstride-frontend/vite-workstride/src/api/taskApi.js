import axiosInstance from "./axiosInstance";

// Get all tasks (filtered by user role automatically on backend)
export const getTasks = async () => {
    const response = await axiosInstance.get("/tasks");
    return response;
};

// Get tasks for specific user (CEO only)
export const getTasksForUser = async (userId) => {
    const response = await axiosInstance.get(`/tasks/user/${userId}`);
    return response;
};

export const uploadTaskFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axiosInstance.post("/upload/task-file", formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        }
    });
    return response.data;
};

export const createTask = async (data) => {
    const taskData = {
        title: data.title,
        description: data.description,
        assigned_to: data.assigned_to || null,
        priority: data.priority || 'Medium',
        start_date: data.start_date || null,
        start_time: data.start_time || null,
        end_date: data.end_date || null,
        end_time: data.end_time || null,
        project_id: data.project_id || null, // ADD PROJECT ID
        fileUrl: data.fileUrl || null,
        fileName: data.fileName || null
    };

    console.log("📤 API Sending:", taskData);
    const response = await axiosInstance.post("/tasks", taskData);
    return response;
};

// Update task
export const updateTask = async (id, data) => {
    const taskData = {
        ...data,
        project_id: data.project_id || null, // ADD PROJECT ID
        fileUrl: data.fileUrl || null,
        fileName: data.fileName || null
    };

    const response = await axiosInstance.put(`/tasks/${id}`, taskData);
    return response;
};

// Reassign task to another user
export const reassignTask = async (taskId, data) => {
    const response = await axiosInstance.put(`/tasks/${taskId}/reassign`, data);
    return response;
};

// Delete task
export const deleteTask = async (id) => {
    const response = await axiosInstance.delete(`/tasks/${id}`);
    return response;
};

// Task priority options (matching your backend)
export const TASK_PRIORITIES = {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High'
};

// Task status options (your backend uses default status)
export const TASK_STATUSES = {
    PENDING: 'Pending',
    IN_PROGRESS: 'In Progress',
    COMPLETED: 'Completed'
};

// Helper function to get priority color
export const getPriorityColor = (priority) => {
    switch (priority) {
        case 'High':
            return '#ef4444';
        case 'Medium':
            return '#f59e0b';
        case 'Low':
            return '#10b981';
        default:
            return '#6b7280';
    }
};

// Helper function to get status color
export const getStatusColor = (status) => {
    switch (status) {
        case 'Completed':
            return '#10b981';
        case 'In Progress':
            return '#3b82f6';
        case 'Pending':
            return '#f59e0b';
        default:
            return '#6b7280';
    }
};