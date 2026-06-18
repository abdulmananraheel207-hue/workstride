import React from "react";
import LoginForm from "../components/Auth/LoginForm";
import '../styles/Authpages.css';

function LoginPage() {
    return (
        <div className="auth-page">
            <div className="auth-container">
                <div className="auth-header">
                    <h1>WorkStride</h1>
                    <p>Welcome back! Sign in to manage your team</p>
                </div>

                <LoginForm />

                <div className="auth-footer">
                    <p>Don't have an account? <a href="/register">Register your company</a></p>
                </div>
            </div>
        </div>
    );
}

export default LoginPage;