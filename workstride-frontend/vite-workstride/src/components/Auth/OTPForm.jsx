import React, { useState, useEffect } from "react";
import { verifyOtp } from "../../api/authApi";
import { toast } from 'react-toastify';

const OTPForm = ({ email, onVerified }) => {
    const [otp, setOtp] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [countdown, setCountdown] = useState(60);

    useEffect(() => {
        const timer = setInterval(() => {
            setCountdown((prev) => prev > 0 ? prev - 1 : 0);
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!otp.trim()) {
            setError("Please enter the OTP");
            return;
        }

        if (otp.length !== 6) {
            setError("OTP must be 6 digits");
            return;
        }

        setLoading(true);
        setError("");

        try {
            await verifyOtp({ email, otp });
            toast.success("Email verified successfully!");
            onVerified();
        } catch (err) {
            const errorMessage = err.response?.data?.error || "OTP verification failed";
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleResendOTP = async () => {
        setResendLoading(true);
        try {
            // You would implement resend OTP API call here
            toast.success("New OTP sent to your email!");
            setCountdown(60);
        } catch (err) {
            toast.error("Failed to resend OTP");
        } finally {
            setResendLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="auth-form">
            <div className="otp-info">
                <p>We've sent a 6-digit verification code to</p>
                <strong>{email}</strong>
            </div>

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            <div className="form-group">
                <label className="form-label">Enter Verification Code</label>
                <input
                    type="text"
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setOtp(value);
                        if (error) setError("");
                    }}
                    className={`form-input ${error ? 'error' : ''}`}
                    style={{ textAlign: 'center', fontSize: '1.25rem', letterSpacing: '0.5rem' }}
                    maxLength={6}
                />
            </div>

            <button
                type="submit"
                className="auth-button"
                disabled={loading}
            >
                {loading ? "Verifying..." : "Verify Email"}
            </button>

            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                {countdown > 0 ? (
                    <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                        Resend code in {countdown} seconds
                    </p>
                ) : (
                    <button
                        type="button"
                        onClick={handleResendOTP}
                        disabled={resendLoading}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#3b82f6',
                            fontSize: '0.875rem',
                            cursor: 'pointer',
                            textDecoration: 'underline'
                        }}
                    >
                        {resendLoading ? "Sending..." : "Resend Code"}
                    </button>
                )}
            </div>
        </form>
    );
};

export default OTPForm;