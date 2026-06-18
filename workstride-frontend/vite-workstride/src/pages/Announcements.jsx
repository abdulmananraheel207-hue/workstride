import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getAnnouncements, createAnnouncement, deleteAnnouncement, markAsRead } from '../api/announcementApi';
import { getUserChatDepartments } from '../api/chatApi';
import { toast } from 'react-toastify';
import '../styles/Announcements.css';

const Announcements = () => {
    const { user } = useContext(AuthContext);
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [apiError, setApiError] = useState(false);
    const [departments, setDepartments] = useState([]);
    const [newAnnouncement, setNewAnnouncement] = useState({
        title: '',
        message: '',
        department: 'all'
    });

    // Check if user is CEO
    const isCEO = () => {
        const isUserCEO =
            user?.role === 'CEO' ||
            user?.role === 'ceo' ||
            user?.is_ceo === true ||
            user?.user_role === 'CEO';
        return isUserCEO;
    };

    // Fetch departments using the same function as chat
    const fetchDepartments = async () => {
        try {
            const response = await getUserChatDepartments();
            const userDepartments = response.data || [];

            // Add "All Departments" option for common announcements
            const allDepartments = [
                { value: 'all', label: 'All Departments (Common)' },
                ...userDepartments.map(dept => ({
                    value: dept,
                    label: `${dept.charAt(0).toUpperCase() + dept.slice(1)} Department`
                }))
            ];

            setDepartments(allDepartments);
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Failed to load departments');
        }
    };

    // Fetch announcements
    const fetchAnnouncements = async () => {
        try {
            setLoading(true);
            setApiError(false);
            const response = await getAnnouncements();
            if (response.data.success) {
                const allAnnouncements = response.data.data || [];

                // Filter announcements based on user's department
                const filteredAnnouncements = allAnnouncements.filter(announcement => {
                    // CEO can see all announcements
                    if (isCEO()) return true;

                    // Regular users see:
                    // 1. Common announcements (department = 'all'), OR
                    // 2. Announcements for their specific department
                    const announcementDept = announcement.department || 'all';
                    return announcementDept === 'all' ||
                        announcementDept === user?.department;
                });

                setAnnouncements(filteredAnnouncements);
            }
        } catch (error) {
            console.error('Error fetching announcements:', error);
            setApiError(true);
        } finally {
            setLoading(false);
        }
    };

    // Create new announcement
    const handleCreateAnnouncement = async (e) => {
        e.preventDefault();
        if (!newAnnouncement.title.trim() || !newAnnouncement.message.trim()) {
            toast.error('Please fill in all fields');
            return;
        }

        try {
            const response = await createAnnouncement(newAnnouncement);
            if (response.data.success) {
                toast.success('Announcement created successfully!');
                setNewAnnouncement({ title: '', message: '', department: 'all' });
                setShowForm(false);
                fetchAnnouncements();
            }
        } catch (error) {
            console.error('Error creating announcement:', error);
            if (error.response?.status === 403) {
                toast.error('Access denied. Only CEO can create announcements.');
            } else {
                toast.error('Failed to create announcement');
            }
        }
    };

    // Delete announcement (only CEO)
    const handleDeleteAnnouncement = async (announcementId) => {
        if (!window.confirm('Are you sure you want to delete this announcement?')) {
            return;
        }

        try {
            const response = await deleteAnnouncement(announcementId);
            if (response.data.success) {
                toast.success('Announcement deleted successfully!');
                fetchAnnouncements();
            }
        } catch (error) {
            console.error('Error deleting announcement:', error);
            if (error.response?.status === 403) {
                toast.error('Access denied. Only CEO can delete announcements.');
            } else {
                toast.error('Failed to delete announcement');
            }
        }
    };

    // Mark announcement as read
    const handleMarkAsRead = async (announcementId) => {
        try {
            await markAsRead(announcementId);
            setAnnouncements(prev =>
                prev.map(ann =>
                    ann.announcement_id === announcementId
                        ? { ...ann, is_read: true }
                        : ann
                )
            );
        } catch (error) {
            console.error('Error marking announcement as read:', error);
        }
    };

    useEffect(() => {
        fetchAnnouncements();
        if (isCEO()) {
            fetchDepartments();
        }
    }, []);

    const getDepartmentColor = (department) => {
        const dept = department || 'all';
        const colors = {
            'all': '#3b82f6',
            'tech': '#10b981',
            'hr': '#f59e0b',
            'marketing': '#ef4444',
            'sales': '#8b5cf6',
            'finance': '#06b6d4',
            'operations': '#f97316',
            'support': '#84cc16'
        };
        return colors[dept] || '#6b7280';
    };

    const getDepartmentIcon = (department) => {
        const dept = department || 'all';
        const icons = {
            'all': '🏢',
            'tech': '💻',
            'hr': '👥',
            'marketing': '📢',
            'sales': '💰',
            'finance': '📊',
            'operations': '⚙️',
            'support': '🛠️'
        };
        return icons[dept] || '📋';
    };

    const getDepartmentLabel = (department) => {
        const dept = department || 'all';
        if (dept === 'all') return 'All Departments';
        return `${dept.charAt(0).toUpperCase() + dept.slice(1)} Department`;
    };

    return (
        <div className="announcements-container">
            <div className="announcements-header">
                <h1>Announcements</h1>
                {isCEO() && (
                    <button
                        className="btn-create-announcement"
                        onClick={() => setShowForm(!showForm)}
                    >
                        {showForm ? 'Cancel' : '+ New Announcement'}
                    </button>
                )}
            </div>

            {/* Department Info for non-CEO users */}
            {!isCEO() && user?.department && (
                <div className="department-info">
                    <span className="user-department-badge">
                        {getDepartmentIcon(user.department)} Viewing announcements for: {getDepartmentLabel(user.department)}
                    </span>
                </div>
            )}

            {/* Create Announcement Form */}
            {showForm && isCEO() && (
                <div className="announcement-form">
                    <h3>Create New Announcement</h3>

                    <form onSubmit={handleCreateAnnouncement}>
                        <div className="form-group">
                            <label>Title *</label>
                            <input
                                type="text"
                                value={newAnnouncement.title}
                                onChange={(e) => setNewAnnouncement({
                                    ...newAnnouncement,
                                    title: e.target.value
                                })}
                                placeholder="Enter announcement title"
                                maxLength={200}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Message *</label>
                            <textarea
                                value={newAnnouncement.message}
                                onChange={(e) => setNewAnnouncement({
                                    ...newAnnouncement,
                                    message: e.target.value
                                })}
                                placeholder="Enter announcement message"
                                rows="4"
                                maxLength={1000}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Target Department</label>
                            <select
                                value={newAnnouncement.department}
                                onChange={(e) => setNewAnnouncement({
                                    ...newAnnouncement,
                                    department: e.target.value
                                })}
                            >
                                {departments.map(dept => (
                                    <option key={dept.value} value={dept.value}>
                                        {dept.label}
                                    </option>
                                ))}
                            </select>
                            <small className="form-help">
                                {newAnnouncement.department === 'all'
                                    ? 'This announcement will be visible to all departments'
                                    : `This announcement will only be visible to ${newAnnouncement.department} department`
                                }
                            </small>
                        </div>

                        <div className="form-actions">
                            <button type="submit" className="btn-submit">
                                Create Announcement
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Announcements List */}
            <div className="announcements-list">
                {loading ? (
                    <div className="loading">Loading announcements...</div>
                ) : announcements.length === 0 ? (
                    <div className="no-announcements">
                        <h3>No announcements yet</h3>
                        <p>When announcements are made for your department, they will appear here.</p>
                    </div>
                ) : (
                    announcements.map((announcement) => {
                        const department = announcement.department || 'all';

                        return (
                            <div
                                key={announcement.announcement_id}
                                className={`announcement-card ${announcement.is_read ? 'read' : 'unread'} department-${department}`}
                                onClick={() => !announcement.is_read && handleMarkAsRead(announcement.announcement_id)}
                            >
                                <div className="announcement-header">
                                    <div className="announcement-title-section">
                                        <span
                                            className="department-indicator"
                                            style={{ color: getDepartmentColor(department) }}
                                            title={getDepartmentLabel(department)}
                                        >
                                            {getDepartmentIcon(department)}
                                        </span>
                                        <h3 className="announcement-title">{announcement.title}</h3>
                                        {!announcement.is_read && <span className="unread-badge">New</span>}
                                    </div>

                                    <div className="announcement-actions">
                                        <span className="announcement-author">
                                            By {announcement.author_name || 'CEO'}
                                        </span>
                                        {isCEO() && (
                                            <button
                                                className="btn-delete"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteAnnouncement(announcement.announcement_id);
                                                }}
                                                title="Delete announcement"
                                            >
                                                🗑️
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="announcement-message">
                                    {announcement.message}
                                </div>

                                <div className="announcement-footer">
                                    <span className="announcement-date">
                                        {new Date(announcement.created_at).toLocaleString()}
                                    </span>
                                    <span
                                        className="department-badge"
                                        style={{
                                            backgroundColor: getDepartmentColor(department),
                                            color: 'white',
                                            borderRadius: '10px',
                                            padding: '2px 8px',
                                        }}
                                    >
                                        {getDepartmentLabel(department)}
                                    </span>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default Announcements;