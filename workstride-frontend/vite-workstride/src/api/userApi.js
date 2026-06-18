import axiosInstance from "./axiosInstance";

// Get all company users
export const getCompanyUsers = async () => {
    const response = await axiosInstance.get("/users");
    return response;
};

// Get subordinates for current user
export const getSubordinates = async () => {
    const response = await axiosInstance.get("/users/subordinates");
    return response;
};

// Get user profile
export const getUserProfile = async () => {
    const response = await axiosInstance.get("/users/profile");
    return response;
};

// Upload profile picture
export const uploadProfilePicture = async (file) => {
    const formData = new FormData();
    formData.append('profileImage', file);

    const response = await axiosInstance.post("/users/upload-profile-picture", formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response;
};

// Delete company (CEO only)
export const deleteCompany = async () => {
    const response = await axiosInstance.delete("/users/company");
    return response;
};

// Upload CV
export const uploadCV = async (file) => {
    const formData = new FormData();
    formData.append('cv', file);

    const response = await axiosInstance.post("/users/upload-cv", formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response;
};

// Change password
export const changePassword = async (passwordData) => {
    const response = await axiosInstance.put("/users/change-password", passwordData);
    return response;
};

// Get CV for a user
export const getCV = async (userId) => {
    const response = await axiosInstance.get(`/users/cv/${userId}`);
    return response;
};

// Update user profile
export const updateProfile = async (profileData) => {
    const response = await axiosInstance.put("/users/profile", profileData);
    return response;
};