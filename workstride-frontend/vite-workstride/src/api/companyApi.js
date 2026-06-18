import axiosInstance from "./axiosInstance";

export const getCompanyById = async (companyId) => {
    try {
        const response = await axiosInstance.get(`/companies/${companyId}`);
        return response;
    } catch (error) {
        console.error('Error fetching company:', error);
        throw error;
    }
};

export const getCompanyByUserId = async (userId) => {
    try {
        const response = await axiosInstance.get(`/companies/user/${userId}`);
        return response;
    } catch (error) {
        console.error('Error fetching user company:', error);
        throw error;
    }
};