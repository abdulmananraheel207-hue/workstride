import React from 'react';
import '../../styles/TaskDetails.css';

const TaskDetails = ({ task, onClose, onStatusUpdate, onEdit, onDelete }) => {
    const formatDateTime = (dateString, timeString) => {
        if (!dateString) return 'Not set';

        try {
            const date = new Date(`${dateString}T${timeString || '00:00:00'}`);
            return date.toLocaleString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (error) {
            return 'Invalid date';
        }
    };

    const handleStatusChange = (e) => {
        onStatusUpdate(task.task_id, e.target.value);
    };

    const handleEdit = () => {
        onEdit(task);
        onClose();
    };

    const handleDelete = () => {
        onDelete(task.task_id);
        onClose();
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return '#ef4444';
            case 'urgent': return '#dc2626';
            case 'medium': return '#f59e0b';
            case 'low': return '#10b981';
            default: return '#6b7280';
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending': return '#ef4444';
            case 'in-progress': return '#f59e0b';
            case 'completed': return '#10b981';
            default: return '#6b7280';
        }
    };

    // Enhanced File Display Component
    const FileDisplayDetails = ({ file }) => {
        if (!file) return null;

        const getFileIcon = (fileName) => {
            const ext = fileName.split('.').pop()?.toLowerCase();
            if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return '🖼️';
            if (ext === 'pdf') return '📄';
            if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) return '📝';
            if (['xls', 'xlsx', 'csv'].includes(ext)) return '📊';
            if (['zip', 'rar', '7z', 'tar'].includes(ext)) return '📦';
            if (['mp4', 'avi', 'mov', 'wmv'].includes(ext)) return '🎬';
            if (['mp3', 'wav', 'ogg'].includes(ext)) return '🎵';
            return '📎';
        };

        const handleFileClick = () => {
            try {
                // Handle both file structures (from description parsing and dedicated file field)
                let fileUrl = file.fileUrl || file.url;
                const fileName = file.fileName || file.name;

                if (!fileUrl) {
                    console.error('No file URL provided');
                    return;
                }

                // If it's already a full URL, use it directly
                if (fileUrl.startsWith('http')) {
                    window.open(fileUrl, '_blank');
                    return;
                }

                // Handle encoded URLs and relative paths
                const decodedUrl = decodeURIComponent(fileUrl);

                // Ensure the path starts with /uploads/
                let finalUrl = decodedUrl;
                if (!finalUrl.startsWith('/') && !finalUrl.startsWith('uploads/')) {
                    finalUrl = `/uploads/${finalUrl}`;
                } else if (finalUrl.startsWith('uploads/')) {
                    finalUrl = `/${finalUrl}`;
                }

                const fullUrl = `http://localhost:5000${finalUrl}`;
                console.log('📤 Opening file from details:', fullUrl);
                window.open(fullUrl, '_blank');
            } catch (error) {
                console.error('Error opening file:', error);
            }
        };

        return (
            <div className="file-attachment-details" onClick={handleFileClick}>
                <div className="file-icon-details">{getFileIcon(file.fileName || file.name)}</div>
                <div className="file-info-details">
                    <div className="file-name-details">{file.fileName || file.name || 'Download file'}</div>
                    <div className="file-click-hint">Click to view</div>
                </div>
            </div>
        );
    };

    // Enhanced parseDescription function
    const parseDescription = (description) => {
        if (!description || typeof description !== 'string') {
            return { text: description, file: null };
        }

        // Multiple file pattern formats
        const filePatterns = [
            /\[FILE:([^:\]]+):([^:\]]+)\]/g,  // [FILE:url:filename]
            /\[FILE:([^\]]+)\]/g,              // [FILE:fullUrl]
        ];

        let file = null;
        let text = description;

        for (const pattern of filePatterns) {
            const matches = [...description.matchAll(pattern)];

            if (matches.length > 0) {
                const lastMatch = matches[matches.length - 1];

                if (pattern === filePatterns[0] && lastMatch[2]) {
                    // Format: [FILE:url:filename]
                    file = {
                        fileUrl: lastMatch[1].trim(),
                        fileName: lastMatch[2].trim()
                    };
                } else if (pattern === filePatterns[1] && lastMatch[1]) {
                    // Format: [FILE:fullUrl]
                    const urlParts = lastMatch[1].split('/');
                    file = {
                        fileUrl: lastMatch[1].trim(),
                        fileName: urlParts[urlParts.length - 1] || 'file'
                    };
                }

                // Remove ALL file tags from description for display
                text = description.replace(pattern, '').trim();
                break;
            }
        }

        return { text, file };
    };

    // Get file from task (dedicated field first, then parse description)
    const getTaskFile = () => {
        // Check if task has dedicated file field
        if (task.file) {
            return task.file;
        }

        // Fallback to parsing description
        if (task.description && typeof task.description === 'string') {
            return parseDescription(task.description).file;
        }

        return null;
    };

    // Get clean description text (without file tags)
    const getCleanDescription = () => {
        if (!task.description) return '';

        if (typeof task.description === 'string') {
            return parseDescription(task.description).text;
        }

        return task.description;
    };

    const taskFile = getTaskFile();
    const cleanDescription = getCleanDescription();

    return (
        <div className="task-details-overlay" onClick={onClose}>
            <div className="task-details-modal" onClick={(e) => e.stopPropagation()}>
                <div className="task-details-header">
                    <h2 className="task-details-title">{task.title}</h2>
                    <button className="close-button" onClick={onClose}>×</button>
                </div>

                <div className="task-details-content">
                    <div className="task-details-section">
                        <h3>Description</h3>
                        <p className="task-description">
                            {cleanDescription || 'No description provided'}
                        </p>
                    </div>

                    {/* File Attachment Section - Show if file exists */}
                    {taskFile && (
                        <div className="task-details-section">
                            <h3>Attached File</h3>
                            <FileDisplayDetails file={taskFile} />
                        </div>
                    )}

                    <div className="task-details-grid">
                        <div className="detail-item">
                            <label>Status</label>
                            <div className="status-select-container">
                                <select
                                    value={task.status || 'pending'}
                                    onChange={handleStatusChange}
                                    className="status-select"
                                    style={{ borderLeftColor: getStatusColor(task.status) }}
                                >
                                    <option value="pending">Pending</option>
                                    <option value="in-progress">In Progress</option>
                                    <option value="completed">Completed</option>
                                </select>
                            </div>
                        </div>

                        <div className="detail-item">
                            <label>Priority</label>
                            <span
                                className="priority-badge"
                                style={{
                                    backgroundColor: getPriorityColor(task.priority),
                                    color: 'white'
                                }}
                            >
                                {task.priority || 'medium'}
                            </span>
                        </div>

                        <div className="detail-item">
                            <label>Start Date & Time</label>
                            <span>{formatDateTime(task.start_date, task.start_time)}</span>
                        </div>

                        <div className="detail-item">
                            <label>End Date & Time</label>
                            <span>{formatDateTime(task.end_date, task.end_time)}</span>
                        </div>

                        <div className="detail-item">
                            <label>Assigned By</label>
                            <span>{task.assigned_by_name || task.assigned_by_email || 'Unknown'}</span>
                        </div>

                        <div className="detail-item">
                            <label>Assigned To</label>
                            <span>{task.assigned_to_name || task.assigned_to_email || 'Unassigned'}</span>
                        </div>
                    </div>

                    {task.created_at && (
                        <div className="task-details-section">
                            <h3>Task Information</h3>
                            <div className="task-meta-info">
                                <p><strong>Created:</strong> {new Date(task.created_at).toLocaleString()}</p>
                                {task.completed_at && (
                                    <p><strong>Completed:</strong> {new Date(task.completed_at).toLocaleString()}</p>
                                )}
                                {task.updated_at && (
                                    <p><strong>Last Updated:</strong> {new Date(task.updated_at).toLocaleString()}</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="task-details-actions">
                    <button className="edit-button" onClick={handleEdit}>
                        Edit Task
                    </button>
                    <button className="delete-button" onClick={handleDelete}>
                        Delete Task
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TaskDetails;