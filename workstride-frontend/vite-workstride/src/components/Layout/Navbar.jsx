import React, { useContext, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { toast } from 'react-toastify';
import '../../styles/Navbar.css';
import { extractNameFromEmail } from "../../utils/helpers";
import { getNotifications, markAsRead, markAllAsRead, getUnreadCount } from "../../api/notificationApi";
import { getUserProfile } from "../../api/userApi";

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [userProfile, setUserProfile] = useState(null);

    // Fetch user profile for avatar image
    const fetchUserProfile = async () => {
        if (!user) return;

        try {
            const response = await getUserProfile();
            if (response.data.success) {
                setUserProfile(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching user profile:', error);
        }
    };

    useEffect(() => {
        if (user) {
            fetchUserProfile();
        }
    }, [user]);

    const handleLogout = () => {
        logout();
        toast.success("Logged out successfully!");
        navigate("/login");
    };

    // Close profile menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (showProfileMenu && !event.target.closest('.profile-menu-container')) {
                setShowProfileMenu(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showProfileMenu]);

    // Fetch notifications - USING IMPORTED API FUNCTION
    const fetchNotifications = async () => {
        if (!user) return;

        try {
            setLoading(true);
            const response = await getNotifications(); // Use imported function
            const data = response.data;

            if (data.success) {
                setNotifications(data.data || []);
                const unread = (data.data || []).filter(n => !n.is_read).length;
                setUnreadCount(unread);
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
            toast.error('Failed to fetch notifications');
        } finally {
            setLoading(false);
        }
    };

    // Fetch unread count - USING IMPORTED API FUNCTION
    const fetchUnreadCount = async () => {
        if (!user) return;

        try {
            const response = await getUnreadCount(); // Use imported function
            const data = response.data;

            if (data.success) {
                setUnreadCount(data.data.unread_count);
            }
        } catch (error) {
            console.error('Error fetching unread count:', error);
        }
    };

    const toggleNotifications = async () => {
        if (!showNotifications) {
            await fetchNotifications();
        }
        setShowNotifications(!showNotifications);
    };

    const handleMarkAsRead = async (notificationId) => {
        try {
            await markAsRead(notificationId); // Use imported function

            // Update local state
            setNotifications(prev =>
                prev.map(n =>
                    n.notification_id === notificationId
                        ? { ...n, is_read: true }
                        : n
                )
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await markAllAsRead(); // Use imported function

            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
            toast.success('All notifications marked as read');
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    // Handle chat notification click
    const handleChatNotificationClick = (notification) => {
        // Mark as read
        handleMarkAsRead(notification.notification_id);

        // Open chat widget
        openChatWidget();

        // Close notifications dropdown
        setShowNotifications(false);
    };

    // Function to open chat widget
    const openChatWidget = () => {
        // Trigger the chat button click
        const chatButton = document.querySelector('.chat-widget-toggle');
        if (chatButton) {
            chatButton.click();
        } else {
            toast.info('Open the chat widget from the bottom-right corner');
        }
    };

    // Get notification icon based on type
    const getNotificationIcon = (type) => {
        switch (type) {
            case 'chat_message':
                return '💬';
            case 'task_assigned':
                return '📋';
            case 'task_updated':
                return '✏️';
            case 'task_completed':
                return '✅';
            case 'task_reassigned':
                return '🔄';
            case 'system':
                return '⚙️';
            case 'announcement':
                return '📢';
            default:
                return '🔔';
        }
    };

    // Get notification class based on type
    const getNotificationClass = (type) => {
        switch (type) {
            case 'chat_message':
                return 'chat-notification';
            case 'task_assigned':
                return 'task-notification';
            case 'task_updated':
                return 'update-notification';
            case 'task_completed':
                return 'complete-notification';
            default:
                return 'default-notification';
        }
    };

    // Close notifications when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (showNotifications && !event.target.closest('.notifications-container')) {
                setShowNotifications(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showNotifications]);

    // Fetch unread count on component mount
    useEffect(() => {
        if (user) {
            fetchUnreadCount();
            fetchUserProfile(); // Fetch profile when user logs in

            // Optional: Set up polling for real-time updates
            const interval = setInterval(fetchUnreadCount, 30000);
            return () => clearInterval(interval);
        }
    }, [user]);

    return (
        <nav className="navbar">
            <div className="navbar-container">
                <Link to="/" className="navbar-brand">
                    WORKSTRIDE - Task Management
                </Link>

                <div className="navbar-menu">
                    {user ? (
                        <div className="user-menu">
                            {/* Notifications Bell */}
                            <div className="notifications-container">
                                <button
                                    className="notification-bell"
                                    onClick={toggleNotifications}
                                    title="Notifications"
                                >
                                    <svg
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                                    </svg>
                                    {unreadCount > 0 && (
                                        <span className="notification-badge">
                                            {unreadCount > 99 ? '99+' : unreadCount}
                                        </span>
                                    )}
                                </button>

                                {/* Notifications Dropdown */}
                                {showNotifications && (
                                    <div className="notifications-dropdown">
                                        <div className="notifications-header">
                                            <h3>Notifications</h3>
                                            <div>
                                                {unreadCount > 0 && (
                                                    <button
                                                        onClick={handleMarkAllAsRead}
                                                        className="mark-all-read-btn"
                                                    >
                                                        Mark all read
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => setShowNotifications(false)}
                                                    className="close-notifications"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        </div>

                                        <div className="notifications-list">
                                            {loading ? (
                                                <div className="notification-loading">
                                                    Loading notifications...
                                                </div>
                                            ) : notifications.length === 0 ? (
                                                <div className="notification-empty">
                                                    No notifications yet
                                                    <br />
                                                    <small>You're all caught up!</small>
                                                </div>
                                            ) : (
                                                notifications.map(notification => (
                                                    <div
                                                        key={notification.notification_id}
                                                        className={`notification-item ${notification.is_read ? 'read' : 'unread'} ${getNotificationClass(notification.type)}`}
                                                        onClick={() => {
                                                            if (!notification.is_read) {
                                                                handleMarkAsRead(notification.notification_id);
                                                            }
                                                            // Special handling for chat notifications
                                                            if (notification.type === 'chat_message') {
                                                                handleChatNotificationClick(notification);
                                                            }
                                                        }}
                                                    >
                                                        <div className="notification-icon">
                                                            {getNotificationIcon(notification.type)}
                                                        </div>
                                                        <div className="notification-content">
                                                            <div className="notification-title">
                                                                {notification.title}
                                                                {!notification.is_read && <span className="unread-dot"></span>}
                                                            </div>
                                                            <div className="notification-message">
                                                                {notification.message}
                                                            </div>
                                                            <div className="notification-time">
                                                                {new Date(notification.created_at).toLocaleString()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>


                            <div className="profile-menu-container">
                                <div className="user-actions">
                                    {/* Profile Button */}
                                    <button
                                        className="profile-btn"
                                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                                        title="Profile"
                                    >
                                        <div className="profile-avatar">
                                            {userProfile?.profile_picture ? (
                                                <img
                                                    src={`http://localhost:5000${userProfile.profile_picture}`}
                                                    alt="Profile"
                                                    className="profile-avatar-img"
                                                />
                                            ) : (
                                                extractNameFromEmail(user.email).charAt(0).toUpperCase()
                                            )}
                                        </div>
                                        <span className="user-info">
                                            Welcome, {extractNameFromEmail(user.email)}
                                        </span>
                                        <span className="dropdown-arrow">▼</span>
                                    </button>

                                    {/* Profile Dropdown Menu */}
                                    {showProfileMenu && (
                                        <div className="profile-dropdown">
                                            <div className="profile-header">

                                                <div className="profile-info">
                                                    <div className="profile-name">{extractNameFromEmail(user.email)}</div>
                                                    <div className="profile-email">{user.email}</div>
                                                    <div className="profile-role">{user.role}</div>
                                                </div>
                                            </div>


                                            <div className="profile-menu-items">

                                                <button
                                                    className="profile-menu-item"
                                                    onClick={() => navigate('/profile')}
                                                >
                                                    <span className="menu-icon">👤</span>
                                                    <span>Edit Profile</span>
                                                </button>

                                                <button className="profile-menu-item" onClick={handleLogout}>
                                                    <span className="menu-icon">🚪</span>
                                                    <span>Logout</span>
                                                </button>


                                            </div>
                                        </div>
                                    )}


                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="auth-links">
                            <Link to="/login" className="nav-link">Sign In</Link>
                            <Link to="/register" className="nav-link register-link">Get Started</Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;