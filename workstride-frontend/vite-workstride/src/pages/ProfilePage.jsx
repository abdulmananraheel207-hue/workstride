import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { getUserProfile, uploadProfilePicture, uploadCV, changePassword, deleteCompany } from '../api/userApi';
import '../styles/ProfilePage.css';

const ProfilePage = () => {
    const { user, logout } = useAuth();
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [showDeleteCompany, setShowDeleteCompany] = useState(false);
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const profileFileInputRef = useRef(null);
    const cvFileInputRef = useRef(null);

    useEffect(() => {
        fetchUserProfile();
    }, []);

    const fetchUserProfile = async () => {
        try {
            const response = await getUserProfile();
            if (response.data.success) {
                setUserProfile(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching user profile:', error);
            toast.error('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleProfilePictureUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        try {
            await uploadProfilePicture(file);
            toast.success('Profile picture updated successfully!');
            fetchUserProfile();
        } catch (error) {
            const msg = error.response?.data?.message || 'Failed to upload profile picture';
            toast.error(msg);
        }
    };

    const handleCVUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        try {
            await uploadCV(file);
            toast.success('CV uploaded successfully!');
            fetchUserProfile();
        } catch (error) {
            const msg = error.response?.data?.message || 'Failed to upload CV';
            toast.error(msg);
        }
    };

    const handleViewCV = () => {
        if (!userProfile?.cv_path) {
            toast.warn("No CV has been uploaded yet.");
            return;
        }
        const cvUrl = `http://localhost:5000${userProfile.cv_path}`;
        window.open(cvUrl, '_blank');
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('New passwords do not match');
            return;
        }

        try {
            await changePassword(passwordData);
            toast.success('Password changed successfully!');
            setShowChangePassword(false);
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error) {
            const msg = error.response?.data?.message || 'Failed to change password';
            toast.error(msg);
        }
    };

    const isCEO = () => {
        return user?.role?.toLowerCase() === 'ceo';
    };

    const handleDeleteCompany = async () => {
        if (!window.confirm('Are you absolutely sure? This will permanently delete the entire company and all data!')) {
            return;
        }

        try {
            console.log('🔄 Starting company deletion...');
            const response = await deleteCompany();
            console.log('✅ Company deletion response:', response);

            toast.success('Company deleted successfully!');
            logout();
        } catch (error) {
            console.error('❌ Error deleting company:', error);
            console.log('🔍 Error details:', {
                status: error.response?.status,
                data: error.response?.data,
                message: error.message
            });

            const msg = error.response?.data?.message || error.response?.data?.error || 'Failed to delete company';
            toast.error(msg);
        }
    };

    if (loading) {
        return <div className="loading">Loading profile...</div>;
    }

    return (
        <div className="profile-page">
            <div className="profile-header">
                <h1>My Profile</h1>
                <p>Manage your personal information and settings</p>
            </div>

            <div className="profile-content">
                {/* Profile Picture Section - UPDATED LAYOUT */}
                <div className="profile-section">
                    <h2>Profile Picture</h2>
                    <div className="profile-picture-section">
                        <div className="profile-picture-container">
                            <div
                                className="profile-avatar-large"
                                onClick={() => profileFileInputRef.current?.click()}
                            >
                                {userProfile?.profile_picture ? (
                                    <img
                                        src={`http://localhost:5000${userProfile.profile_picture}`}
                                        alt="Profile"
                                        className="profile-avatar-img-large"
                                    />
                                ) : (
                                    <div className="profile-avatar-placeholder">
                                        {user?.email?.charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </div>
                            <button
                                className="upload-btn"
                                onClick={() => profileFileInputRef.current?.click()}
                            >
                                Upload Profile Picture
                            </button>
                        </div>
                        <input
                            type="file"
                            ref={profileFileInputRef}
                            onChange={handleProfilePictureUpload}
                            accept="image/*"
                            style={{ display: 'none' }}
                        />
                    </div>
                </div>

                {/* Personal Information Section */}
                <div className="profile-section">
                    <h2>Personal Information</h2>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>Name</label>
                            <p>{userProfile?.name || 'Not set'}</p>
                        </div>
                        <div className="info-item">
                            <label>Email</label>
                            <p>{user?.email}</p>
                        </div>
                        <div className="info-item">
                            <label>Role</label>
                            <p>{userProfile?.role || 'Not set'}</p>
                        </div>
                        <div className="info-item">
                            <label>Department</label>
                            <p>{userProfile?.department || 'Not set'}</p>
                        </div>
                    </div>
                </div>

                {/* CV Section */}
                <div className="profile-section">
                    <h2>Curriculum Vitae (CV)</h2>
                    <div className="cv-section">
                        {userProfile?.cv_path ? (
                            <div className="cv-actions">
                                <button className="view-cv-btn" onClick={handleViewCV}>
                                    View Current CV
                                </button>
                                <span className="cv-filename">
                                    {userProfile.cv_original_name}
                                </span>
                            </div>
                        ) : (
                            <p className="no-cv">No CV uploaded yet</p>
                        )}
                        <button
                            className="upload-CV-btn"
                            onClick={() => cvFileInputRef.current?.click()}
                        >
                            {userProfile?.cv_path ? 'Update CV' : 'Upload CV'}
                        </button>
                        <input
                            type="file"
                            ref={cvFileInputRef}
                            onChange={handleCVUpload}
                            accept=".pdf,.doc,.docx"
                            style={{ display: 'none' }}
                        />
                    </div>
                </div>

                {/* Security Section */}
                <div className="profile-section">
                    <h2>Security</h2>
                    <button
                        className="change-password-btn"
                        onClick={() => setShowChangePassword(true)}
                    >
                        Change Password
                    </button>
                </div>

                {/* CEO Only - Delete Company Section - FIXED BORDER */}
                {isCEO() && (
                    <div className="profile-section danger-section">
                        <h2 className="danger-title">Danger Zone</h2>
                        <div className="danger-content">
                            <div className="danger-warning">
                                <span className="warning-icon">⚠️</span>
                                <div className="danger-text">
                                    <h4>Delete Company</h4>
                                    <p>This action cannot be undone. All company data, users, tasks, and announcements will be permanently deleted.</p>
                                </div>
                            </div>
                            <button
                                className="delete-company-btn"
                                onClick={() => setShowDeleteCompany(true)}
                            >
                                Delete Company
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Change Password Modal */}
            {showChangePassword && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Change Password</h3>
                            <button
                                className="close-button"
                                onClick={() => {
                                    setShowChangePassword(false);
                                    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                                }}
                            >
                                &times;
                            </button>
                        </div>
                        <form onSubmit={handleChangePassword}>
                            <div className="form-group">
                                <label>Current Password</label>
                                <input
                                    type="password"
                                    value={passwordData.currentPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>New Password</label>
                                <input
                                    type="password"
                                    value={passwordData.newPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Confirm New Password</label>
                                <input
                                    type="password"
                                    value={passwordData.confirmPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-cancel" onClick={() => setShowChangePassword(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-confirm">
                                    Change Password
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Company Confirmation Modal */}
            {showDeleteCompany && (
                <div className="modal-overlay">
                    <div className="modal-content delete-company-modal">
                        <div className="modal-header">
                            <h3>Delete Company</h3>
                            <button
                                className="close-button"
                                onClick={() => setShowDeleteCompany(false)}
                            >
                                &times;
                            </button>
                        </div>
                        <div className="confirmation-message">
                            <div className="warning-icon">⚠️</div>
                            <h4>Are you absolutely sure?</h4>
                            <p>This action <strong>cannot be undone</strong>. This will permanently delete:</p>
                            <ul className="deletion-list">
                                <li>All company data</li>
                                <li>All users and their profiles</li>
                                <li>All tasks and projects</li>
                                <li>All announcements and notes</li>
                                <li>All chat messages and files</li>
                            </ul>
                        </div>
                        <div className="modal-actions">
                            <button
                                className="btn-cancel"
                                onClick={() => setShowDeleteCompany(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn-delete-company"
                                onClick={handleDeleteCompany}
                            >
                                Delete Company Permanently
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfilePage;