import React, { useMemo, useState, useContext, useEffect } from "react";
import { reassignTask } from "../../api/taskApi";
import { getSubordinates } from "../../api/userApi";
import '../../styles/TaskItem.css'
import { extractNameFromEmail } from "../../utils/helpers";
import { AuthContext } from "../../context/AuthContext";

// In your TaskItem.js - update the FileDisplay component
const FileDisplay = ({ file }) => {
    if (!file) return null;

    const getFileIcon = (fileName) => {
        const ext = fileName.split('.').pop()?.toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return '🖼️';
        if (ext === 'pdf') return '📄';
        if (['doc', 'docx'].includes(ext)) return '📝';
        if (['xls', 'xlsx'].includes(ext)) return '📊';
        if (['zip', 'rar'].includes(ext)) return '📦';
        return '📎';
    };

    const handleFileClick = () => {
        // Decode the URL to handle spaces properly
        const decodedUrl = decodeURIComponent(file.fileUrl);
        const fullUrl = `http://localhost:5000${decodedUrl}`;
        window.open(fullUrl, '_blank');
    };

    return (
        <div className="file-attachment" onClick={handleFileClick} style={{ cursor: 'pointer' }}>
            <div className="file-icon">{getFileIcon(file.fileName)}</div>
            <div className="file-info">
                <div className="file-name">{file.fileName}</div>
                <div className="file-size">Click to view</div>
            </div>
        </div>
    );
};



// Parse description function
const parseDescription = (description) => {
    if (!description) return { text: '', file: null };

    const fileRegex = /\[FILE:([^:]+):([^\]]+)\]/;
    const match = description.match(fileRegex);

    if (match) {
        const [, fileUrl, fileName] = match;
        const text = description.replace(fileRegex, '').trim();

        return {
            text: text,
            file: {
                fileUrl,
                fileName
            }
        };
    }

    return { text: description, file: null };
};

const useTimeTracking = (task) => {
    const [timeDisplay, setTimeDisplay] = useState('');
    const [isExpired, setIsExpired] = useState(false);

    useEffect(() => {
        const calculateTime = () => {
            if (task.status === 'completed' && task.completed_at) {
                // Calculate time taken
                const createdAt = new Date(task.created_at);
                const completedAt = new Date(task.completed_at);
                const diffMs = completedAt - createdAt;

                const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

                setTimeDisplay(`${days}d ${hours}h ${minutes}m ${seconds}s`);
                setIsExpired(false);
            } else if (task.end_date) {
                // Calculate remaining time
                const endDateStr = task.end_date.includes('T') ? task.end_date.split('T')[0] : task.end_date;
                const endTimeStr = task.end_time || '23:59:59';
                const endDateTime = new Date(`${endDateStr}T${endTimeStr}`);
                const now = new Date();
                const diffMs = endDateTime - now;

                if (diffMs <= 0) {
                    const absDiffMs = Math.abs(diffMs);
                    const days = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));
                    const hours = Math.floor((absDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const minutes = Math.floor((absDiffMs % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((absDiffMs % (1000 * 60)) / 1000);

                    setTimeDisplay(`OVERDUE: ${days}d ${hours}h ${minutes}m ${seconds}s`);
                    setIsExpired(true);
                } else {
                    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

                    setTimeDisplay(`${days}d ${hours}h ${minutes}m ${seconds}s`);
                    setIsExpired(false);
                }
            } else {
                setTimeDisplay('No deadline set');
                setIsExpired(false);
            }
        };

        calculateTime();
        const interval = setInterval(calculateTime, 1000);
        return () => clearInterval(interval);
    }, [task.status, task.completed_at, task.created_at, task.end_date, task.end_time]);

    return { timeDisplay, isExpired };
};

const TaskItem = ({ task, onStatusUpdate, onDelete, onEdit }) => {
    const { user } = useContext(AuthContext);
    const [showReassignDropdown, setShowReassignDropdown] = useState(false);
    const [subordinates, setSubordinates] = useState([]);
    const [loadingSubordinates, setLoadingSubordinates] = useState(false);
    const [showFileView, setShowFileView] = useState(false);

    // Parse description to extract file info
    const { text: descriptionText, file: taskFile } = useMemo(() =>
        parseDescription(task.description || ""),
        [task.description]
    );

    // Debug log - only once when task changes
    React.useEffect(() => {
        console.log('🎨 TaskItem received:', {
            task_id: task.task_id,
            title: task.title,
            start_date: task.start_date,
            start_time: task.start_time,
            end_date: task.end_date,
            end_time: task.end_time
        });
    }, [task.task_id, task.title, task.start_date, task.start_time, task.end_date, task.end_time]);

    // Load subordinates when dropdown opens
    React.useEffect(() => {
        if (showReassignDropdown && subordinates.length === 0) {
            loadSubordinates();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showReassignDropdown]);

    const loadSubordinates = async () => {
        try {
            setLoadingSubordinates(true);
            const response = await getSubordinates();
            setSubordinates(response.data || []);
        } catch (error) {
            console.error('Failed to load subordinates:', error);
        } finally {
            setLoadingSubordinates(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending':
                return '#EA4335';
            case 'in-progress':
                return '#FFC107';
            case 'completed':
                return 'green';
            default:
                return '#333';
        }
    };

    const formatDateTime = useMemo(() => {
        return (dateString, timeString) => {
            if (!dateString) return 'Not set';

            try {
                let cleanedDate = dateString;
                if (dateString.includes('T')) {
                    cleanedDate = dateString.split('T')[0];
                }

                let cleanedTime = timeString || '00:00:00';
                if (cleanedTime && /^\d{2}:\d{2}$/.test(cleanedTime)) {
                    cleanedTime = cleanedTime + ':00';
                }

                const fullDateTimeString = `${cleanedDate}T${cleanedTime}`;
                const date = new Date(fullDateTimeString);

                if (isNaN(date.getTime())) {
                    console.error('Invalid date:', { dateString, timeString, fullDateTimeString });
                    return 'Invalid date';
                }

                const datePart = date.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                });

                const timePart = date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });

                return `${datePart} @ ${timePart}`;

            } catch (error) {
                console.error('Date formatting error:', error, { dateString, timeString });
                return 'Invalid date';
            }
        };
    }, []);

    const formattedStartDate = useMemo(() =>
        formatDateTime(task.start_date, task.start_time),
        [task.start_date, task.start_time, formatDateTime]
    );

    const formattedEndDate = useMemo(() =>
        formatDateTime(task.end_date, task.end_time),
        [task.end_date, task.end_time, formatDateTime]
    );

    const { timeDisplay, isExpired } = useTimeTracking(task);

    const timeStyle = {
        color: task.status === 'completed' ? 'green' : (isExpired ? '#EA4335' : '#1e88e5'),
        fontWeight: '600',
        fontSize: '0.9rem',
        marginTop: '15px',
    };

    const handleStatusChange = (e) => {
        onStatusUpdate(task.task_id, e.target.value);
    };

    const handleEdit = () => {
        console.log('✏️ Editing task:', task);
        onEdit(task);
    };

    const handleReassign = async (newAssigneeId) => {
        try {
            await reassignTask(task.task_id, { assigned_to: newAssigneeId });
            alert('Task reassigned successfully!');
            setShowReassignDropdown(false);
        } catch (error) {
            console.error('Reassignment error:', error);
            alert('Failed to reassign task');
            setShowReassignDropdown(false);
        }
    };

    // Check if current user can reassign this task
    const canReassign = () => {
        if (!user) return false;

        const userRole = (user.role || '').toLowerCase();
        const isCLevel = ['ceo', 'cto', 'cfo', 'coo'].includes(userRole);
        const isManager = ['manager', 'hod'].includes(userRole);

        if (isCLevel) return true;
        if (isManager && task.assigned_user_department === user.department) return true;
        if (task.created_by === user.id) return true;

        return false;
    };

    const userCanReassign = canReassign();

    return (
        <div className="task-item-container">
            <div className="task-item-content">
                <div className="task-item-flex-container">
                    <div className="task-item-main-content">
                        <div className="task-info-section">
                            <div className="task-titles" style={{ color: getStatusColor(task.status) }}>{task.title}</div>
                            <p className="task-description">
                                <span className="task-label">Description:</span>{" "}
                                {descriptionText || "No description provided"}
                            </p>

                            {/* Display file if exists */}
                            {taskFile && showFileView && (
                                <div className="task-file-section">
                                    <FileDisplay file={taskFile} />
                                </div>
                            )}
                        </div>

                        <div className="task-meta-flex">
                            <div className="task-date-item">
                                <span className="task-date-label">Start:</span>
                                <span className="task-date-value">{formattedStartDate}</span>
                            </div>
                            <div className="task-date-item">
                                <span className="task-date-label">End:</span>
                                <span className="task-date-value">{formattedEndDate}</span>
                            </div>
                            <span className={`task-priority-tag priority-${task.priority || "medium"}`}>
                                {task.priority || "medium"}
                            </span>
                        </div>

                        <div className="task-assignment-section">
                            <div className="task-assignment-flex">
                                <div className="task-assignment-item">
                                    <span className="task-assignment-label">Assigned by:</span>
                                    <span className="task-assigned-by-value">
                                        {extractNameFromEmail(task.assigned_by_email) || "Unassigned"}
                                    </span>
                                </div>
                                <div className="task-assignment-item">
                                    <span className="task-assignment-label">
                                        {task.reassigned_to ? "Reassigned to:" : "Assigned to:"}
                                    </span>
                                    <div className="assigned-to-container">
                                        <span className="task-assigned-to-value">
                                            {task.reassigned_to_name ||
                                                task.assigned_to_name ||
                                                extractNameFromEmail(task.assigned_to_email) ||
                                                "Unassigned"}
                                        </span>

                                        {userCanReassign && (
                                            <div className="reassign-dropdown-container">
                                                <button
                                                    className="reassign-button"
                                                    onClick={() => setShowReassignDropdown(!showReassignDropdown)}
                                                    title="Reassign task"
                                                >
                                                    ↷
                                                </button>

                                                {showReassignDropdown && (
                                                    <div className="reassign-dropdown">
                                                        <div className="reassign-dropdown-header">
                                                            Reassign to:
                                                            <button
                                                                onClick={() => setShowReassignDropdown(false)}
                                                                className="close-reassign"
                                                            >
                                                                ×
                                                            </button>
                                                        </div>
                                                        <div className="reassign-options">
                                                            {loadingSubordinates ? (
                                                                <div className="loading-subordinates">Loading...</div>
                                                            ) : subordinates.length > 0 ? (
                                                                subordinates.map(member => (
                                                                    <div
                                                                        key={member.user_id}
                                                                        className="reassign-option"
                                                                        onClick={() => handleReassign(member.user_id)}
                                                                    >
                                                                        {member.name || member.user_email} - {member.user_role}
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div className="no-subordinates">
                                                                    No team members available for reassignment
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {task.reassigned_by_name && (
                                <div className="reassignment-history">
                                    <small>
                                        Reassigned by {task.reassigned_by_name} on{' '}
                                        {new Date(task.reassigned_at).toLocaleDateString()}
                                    </small>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="task-actions-container">
                        <select
                            value={task.status || "pending"}
                            onChange={handleStatusChange}
                            className="task-status-select"
                        >
                            <option value="pending">Pending</option>
                            <option value="in-progress">In Progress</option>
                            <option value="completed">Completed</option>
                        </select>

                        <div className="task-actions-buttons">
                            {/* File View Button */}
                            <button
                                className="action-button"
                                onClick={() => setShowFileView(!showFileView)}
                                title={taskFile ? (showFileView ? "Hide File" : "View File") : "No file attached"}
                                style={{
                                    color: taskFile ? '#3b82f6' : '#6b7280',
                                    opacity: taskFile ? 1 : 0.5
                                }}
                            >
                                {taskFile ? (showFileView ? '📁' : '📎') : '📁'}
                            </button>

                            <button
                                className="action-button"
                                onClick={handleEdit}
                                title="Edit Task"
                                style={{ color: '#FFC107' }}
                            >
                                <svg className="button-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                            </button>

                            <button
                                className="action-button"
                                onClick={() => onDelete(task.task_id)}
                                title="Delete Task"
                                style={{ color: '#EA4335' }}
                            >
                                <svg className="button-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        </div>

                        <div className="task-remaining-time" style={timeStyle}>
                            <strong>
                                {task.status === 'completed' ? 'Time Taken: ' : 'Remaining Time: '}
                            </strong>
                            <span>{timeDisplay}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default React.memo(TaskItem);