import axiosInstance from "./axiosInstance";

export const getProjects = async () => {
    try {
        const response = await axiosInstance.get('/projects');
        return response;
    } catch (error) {
        console.error('Error fetching projects:', error);
        throw error;
    }
};


export const getProjectMembers = async (projectId) => {
    const response = await axiosInstance.get(`/projects/${projectId}/members`);
    return response;
};

export const getProject = async (projectId) => {
    try {
        const response = await axiosInstance.get(`/projects/${projectId}`);
        return response;
    } catch (error) {
        console.error('Error fetching project:', error);
        throw error;
    }
};

export const createProject = async (projectData) => {
    try {
        const response = await axiosInstance.post('/projects', projectData);
        return response;
    } catch (error) {
        console.error('Error creating project:', error);
        throw error;
    }
};

export const getCompanyUsers = async () => {
    try {
        const response = await axiosInstance.get('/users');
        return response;
    } catch (error) {
        console.error('Error fetching company users:', error);
        throw error;
    }
};

// Update project status
export const updateProjectStatus = async (projectId, status) => {
    const response = await axiosInstance.put(`/projects/${projectId}/status`, { status });
    return response;
};

// Update project details
export const updateProject = async (projectId, projectData) => {
    const response = await axiosInstance.put(`/projects/${projectId}`, projectData);
    return response;
};

// Delete project
export const deleteProject = async (projectId) => {
    const response = await axiosInstance.delete(`/projects/${projectId}`);
    return response;
};