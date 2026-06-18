import axiosInstance from "./axiosInstance";

// Send OTP for email verification
export const sendOtp = async (email) => {
    try {
        const response = await axiosInstance.post("/auth/send-otp", { email });
        return response;
    } catch (error) {
        console.error('Send OTP error:', error);
        throw error;
    }
};

// Verify OTP
export const verifyOtp = async (data) => {
    try {
        const response = await axiosInstance.post("/auth/verify-otp", {
            email: data.email,
            otp: data.otp
        });
        return response;
    } catch (error) {
        console.error('Verify OTP error:', error);
        throw error;
    }
};

// Register company and CEO
export const register = async (data) => {
    try {
        const response = await axiosInstance.post("/auth/register", {
            companyName: data.companyName,
            email: data.email,
            password: data.password
        });
        return response;
    } catch (error) {
        console.error('Register error:', error);
        throw error;
    }
};

// Login user
export const login = async (data) => {
    try {
        const response = await axiosInstance.post("/auth/login", {
            email: data.email,
            password: data.password
        });
        return response;
    } catch (error) {
        console.error('Login error:', error);
        throw error;
    }
};