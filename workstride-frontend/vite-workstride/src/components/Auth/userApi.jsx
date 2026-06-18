import axiosInstance from "./axiosInstance";

// Get all company users
export const getCompanyUsers = async () => {
    const response = await axiosInstance.get("/users");
    return response;
};

// Create new user (CEO only)
export const createUser = async (data) => {
    {
        const userData = {
            email: data.email,
            password: data.password,
            role: data.role || 'employee',
            department: data.department,
            reports_to: data.reports_to,
            name: data.name || data.email.split('@')[0]
        };

        const response = await axiosInstance.post("/users", userData);
        return response;
    }
};