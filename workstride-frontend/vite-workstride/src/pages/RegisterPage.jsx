import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import RegisterForm from "../components/Auth/RegisterForm";
import OTPForm from "../components/Auth/OTPForm";
import '../styles/Authpages.css';


function RegisterPage() {
    const [step, setStep] = useState('register'); // 'register', 'verify-otp', or 'complete'
    const [email, setEmail] = useState('');
    const navigate = useNavigate();

    const handleRegistrationComplete = (userEmail) => {
        setEmail(userEmail);
        setStep('verify-otp'); // Move to OTP verification step
    };

    const handleOTPVerified = () => {
        setStep('complete');
        // Redirect to login after successful verification
        setTimeout(() => {
            navigate('/login');
        }, 2000);
    };

    return (
        <div className="auth-page">
            <div className="auth-container">
                <div className="auth-header">
                    <h1>WorkStride</h1>
                    <p>Build your team hierarchy and manage tasks efficiently</p>
                </div>

                {step === 'register' && (
                    <RegisterForm onRegistered={handleRegistrationComplete} />
                )}

                {step === 'verify-otp' && (
                    <OTPForm email={email} onVerified={handleOTPVerified} />
                )}

                {step === 'complete' && (
                    <div className="success-message">
                        <h2>Registration Complete!</h2>
                        <p>Your account has been verified. Redirecting to login...</p>
                    </div>
                )}

                <div className="auth-footer">
                    <p>Already have an account? <a href="/login">Sign in here</a></p>
                </div>
            </div>
        </div>
    );
}

export default RegisterPage;