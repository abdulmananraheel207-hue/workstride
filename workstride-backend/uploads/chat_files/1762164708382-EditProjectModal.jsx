import React, { useState, useEffect } from 'react';
import { updateProject, getCompanyUsers } from '../api/projectApi';
import { toast } from 'react-toastify';
import { useAuth } from '../context/useAuth';
import '../styles/CreateProjectModal.css'; // Reuse the same styles

const EditProjectModal = ({ project, onClose, onProjectUpdated }) => {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [editedProject, setEditedProject] = useState({
        project_name: '',
        description: '',
        start_date: '',
        start_time: '',
        end_date: '',
        end_time: '',
        status: 'planning',
        members: []
    });

    // Check if date inputs should be shown
    const shouldShowDateInputs = () => {
        return editedProject.status !== 'planning';
    };

    useEffect(() => {
        if (project) {
            setEditedProject({
                project_name: project.project_name || '',
                description: project.description || '',
                start_date: project.start_date || '',
                start_time: project.start_time || '',
                end_date: project.end_date || '',
                end_time: project.end_time || '',
                status: project.status || 'planning',
                members: project.members ? project.members.map(m => m.user_id) : []
            });
        }
        fetchCompanyUsers();
    }, [project]);

    const fetchCompanyUsers = async () => {
        try {
            const response = await getCompanyUsers();
            if (response.data) {
                setUsers(response.data);
            }
        } catch (error) {
            console.error('Error fetching users:', error);
            toast.error('Failed to load company users');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!editedProject.project_name.trim()) {
            toast.error('Project name is required');
            return;
        }

        // Validate dates if they are shown
        if (shouldShowDateInputs()) {
            if (editedProject.start_date && editedProject.end_date) {
                const startDate = new Date(editedProject.start_date);
                const endDate = new Date(editedProject.end_date);
                if (endDate < startDate) {
                    toast.error('End date cannot be before start date');
                    return;
                }
            }
        }

        setLoading(true);
        try {
            const response = await updateProject(project.project_id, editedProject);
            if (response.data.success) {
                toast.success('Project updated successfully!');
                onProjectUpdated(response.data.data);
            }
        } catch (error) {
            console.error('Error updating project:', error);
            const errorMessage = error.response?.data?.message || 'Failed to update project';
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const toggleMember = (userId) => {
        setEditedProject(prev => ({
            ...prev,
            members: prev.members.includes(userId)
                ? prev.members.filter(id => id !== userId)
                : [...prev.members, userId]
        }));
    };

    const removeMember = (userId, e) => {
        e.stopPropagation();
        toggleMember(userId);
    };

    // Handle status change
    const handleStatusChange = (status) => {
        setEditedProject(prev => ({
            ...prev,
            status: status,
            // Clear dates when switching back to planning
            ...(status === 'planning' && {
                start_date: '',
                start_time: '',
                end_date: '',
                end_time: ''
            })
        }));
    };

    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.user_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.user_role.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getSelectedMembers = () => {
        return users.filter(user => editedProject.members.includes(user.user_id));
    };

    if (!project) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content create-project-modal">
                <div className="modal-header">
                    <h2>Edit Project</h2>
                    <button className="close-button" onClick={onClose}>×</button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Project Name *</label>
                        <input
                            type="text"
                            value={editedProject.project_name}
                            onChange={(e) => setEditedProject({ ...editedProject, project_name: e.target.value })}
                            placeholder="Enter project name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            value={editedProject.description}
                            onChange={(e) => setEditedProject({ ...editedProject, description: e.target.value })}
                            placeholder="Project description"
                            rows="3"
                        />
                    </div>

                    <div className="form-group">
                        <label>Status</label>
                        <select
                            value={editedProject.status}
                            onChange={(e) => handleStatusChange(e.target.value)}
                        >
                            <option value="planning">Planning</option>
                            <option value="active">Active</option>
                            <option value="on-hold">On Hold</option>
                            <option value="completed">Completed</option>
                        </select>

                        {/* Status Description */}
                        <div className="status-description">
                            {editedProject.status === 'planning' && (
                                <span className="status-info">📋 Project is in planning phase - dates will be set later</span>
                            )}
                            {editedProject.status === 'active' && (
                                <span className="status-info">🚀 Project is currently active - set your timeline</span>
                            )}
                            {editedProject.status === 'on-hold' && (
                                <span className="status-info">⏸️ Project is paused - track current timeline</span>
                            )}
                            {editedProject.status === 'completed' && (
                                <span className="status-info">✅ Project is completed - set final timeline</span>
                            )}
                        </div>
                    </div>

                    {/* Conditional Date Inputs */}
                    {shouldShowDateInputs() && (
                        <>
                            <div className="date-section-header">
                                <h3>Project Timeline</h3>
                                <span className="section-required">Required for {editedProject.status} projects</span>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Start Date *</label>
                                    <input
                                        type="date"
                                        value={editedProject.start_date}
                                        onChange={(e) => setEditedProject({ ...editedProject, start_date: e.target.value })}
                                        required={shouldShowDateInputs()}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Start Time</label>
                                    <input
                                        type="time"
                                        value={editedProject.start_time}
                                        onChange={(e) => setEditedProject({ ...editedProject, start_time: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>End Date *</label>
                                    <input
                                        type="date"
                                        value={editedProject.end_date}
                                        onChange={(e) => setEditedProject({ ...editedProject, end_date: e.target.value })}
                                        required={shouldShowDateInputs()}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>End Time</label>
                                    <input
                                        type="time"
                                        value={editedProject.end_time}
                                        onChange={(e) => setEditedProject({ ...editedProject, end_time: e.target.value })}
                                    />
                                </div>
                            </div>

                            {/* Date Validation Message */}
                            {editedProject.start_date && editedProject.end_date && (
                                <div className="date-info">
                                    {new Date(editedProject.end_date) < new Date(editedProject.start_date) ? (
                                        <span className="date-warning">⚠️ End date is before start date</span>
                                    ) : (
                                        <span className="date-success">✓ Timeline looks good</span>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    <div className="form-group">
                        <label>Team Members</label>

                        {/* Selected Members Chips */}
                        {editedProject.members.length > 0 && (
                            <div className="selected-members">
                                <div className="selected-members-label">
                                    Selected members ({editedProject.members.length})
                                </div>
                                <div className="members-chips">
                                    {getSelectedMembers().map(member => (
                                        <span key={member.user_id} className="member-chip">
                                            <span className="member-avatar">
                                                {member.name.charAt(0).toUpperCase()}
                                            </span>
                                            {member.name}
                                            <button
                                                type="button"
                                                onClick={(e) => removeMember(member.user_id, e)}
                                                className="chip-remove"
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Member Search and Dropdown */}
                        <div className="member-selector">
                            <div
                                className="dropdown-trigger"
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            >
                                <input
                                    type="text"
                                    placeholder="Search team members..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onFocus={() => setIsDropdownOpen(true)}
                                    className="member-search-input"
                                />
                                <span className={`dropdown-arrow ${isDropdownOpen ? 'open' : ''}`}>
                                    ▼
                                </span>
                            </div>

                            {isDropdownOpen && (
                                <div className="dropdown-menu">
                                    <div className="dropdown-header">
                                        <span>Company Members</span>
                                        <span className="member-count">
                                            {filteredUsers.length} found
                                        </span>
                                    </div>

                                    <div className="members-list">
                                        {filteredUsers.length === 0 ? (
                                            <div className="no-members">No members found</div>
                                        ) : (
                                            filteredUsers.map(user => (
                                                <div
                                                    key={user.user_id}
                                                    className={`member-item ${editedProject.members.includes(user.user_id) ? 'selected' : ''}`}
                                                    onClick={() => toggleMember(user.user_id)}
                                                >
                                                    <div className="member-avatar">
                                                        {user.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="member-info">
                                                        <div className="member-name">{user.name}</div>
                                                        <div className="member-details">
                                                            <span className="member-email">{user.user_email}</span>
                                                            <span className="member-role">{user.user_role}</span>
                                                        </div>
                                                    </div>
                                                    <div className="member-checkbox">
                                                        <input
                                                            type="checkbox"
                                                            checked={editedProject.members.includes(user.user_id)}
                                                            onChange={() => { }}
                                                        />
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-cancel" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading ? 'Updating...' : 'Update Project'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditProjectModal;