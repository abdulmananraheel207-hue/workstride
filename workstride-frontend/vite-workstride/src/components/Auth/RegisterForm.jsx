import React, { useState } from "react";
import { register, sendOtp } from "../../api/authApi";
import { toast } from 'react-toastify';

const RegisterForm = ({ onRegistered }) => {
    const [form, setForm] = useState({
        company_name: "",
        email: "",
        password: "",
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const validateForm = () => {
        const newErrors = {};

        if (!form.company_name.trim()) {
            newErrors.company_name = "Company name is required";
        }

        if (!form.email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(form.email)) {
            newErrors.email = "Please enter a valid email";
        }

        if (!form.password) {
            newErrors.password = "Password is required";
        } else if (form.password.length < 6) {
            newErrors.password = "Password must be at least 6 characters";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });

        if (errors[name]) {
            setErrors({ ...errors, [name]: "" });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        setErrors({});

        try {
            console.log('🚀 Starting registration process...');
            console.log('📧 Email:', form.email);
            console.log('🏢 Company:', form.company_name);

            // Step 1: Send OTP first
            console.log('📤 Sending OTP...');
            await sendOtp(form.email);
            console.log('✅ OTP sent successfully');

            // Step 2: Register user and company
            console.log('👤 Creating account...');
            const registerData = {
                companyName: form.company_name,
                email: form.email,
                password: form.password
            };

            const response = await register(registerData);
            console.log('✅ Account created successfully:', response.data);

            toast.success("Account created! Please verify your email with the OTP sent to your inbox.");

            // Call onRegistered to move to OTP verification step
            onRegistered(form.email);

        } catch (err) {
            console.error('❌ Registration error:', err);
            console.error('Error response:', err.response?.data);

            const errorMessage = err.response?.data?.error || "Registration failed. Please try again.";
            toast.error(errorMessage);
            setErrors({ general: errorMessage });
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="auth-form">
            <h2>Create Your Company Account</h2>

            {errors.general && (
                <div className="error-message">
                    {errors.general}
                </div>
            )}

            <div className="form-group">
                <label className="form-label">Company Name</label>
                <input
                    type="text"
                    name="company_name"
                    placeholder="Enter your company name"
                    value={form.company_name}
                    onChange={handleChange}
                    className={`form-input ${errors.company_name ? 'error' : ''}`}
                    required
                />
                {errors.company_name && (
                    <div className="error-message">{errors.company_name}</div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Your Email (CEO Account)</label>
                <input
                    type="email"
                    name="email"
                    placeholder="Enter your email address"
                    value={form.email}
                    onChange={handleChange}
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    required
                />
                {errors.email && (
                    <div className="error-message">{errors.email}</div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Password</label>
                <input
                    type="password"
                    name="password"
                    placeholder="Create a secure password (min 6 characters)"
                    value={form.password}
                    onChange={handleChange}
                    className={`form-input ${errors.password ? 'error' : ''}`}
                    required
                />
                {errors.password && (
                    <div className="error-message">{errors.password}</div>
                )}
            </div>

            <button
                type="submit"
                className="auth-button"
                disabled={loading}
            >
                {loading ? "Creating Account..." : "Create Company Account"}
            </button>
        </form>
    );
};

export default RegisterForm;