import React, { useState, useEffect } from 'react';
import { createProject, getCompanyUsers } from '../api/projectApi';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const CreateProjectModal = ({ onClose, onProjectCreated }) => {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newProject, setNewProject] = useState({
        project_name: '',
        description: '',
        start_date: '',
        start_time: '',
        end_date: '',
        end_time: '',
        status: 'planning', // ADD STATUS FIELD
        members: []
    });

    // ADD STATUS OPTIONS
    const PROJECT_STATUSES = {
        PLANNING: 'planning',
        ACTIVE: 'active',
        ON_HOLD: 'on-hold',
        COMPLETED: 'completed'
    };

    useEffect(() => {
        fetchCompanyUsers();
    }, []);

    const fetchCompanyUsers = async () => {
        try {
            const response = await getCompanyUsers();
            if (response.data) {
                setUsers(response.data);
            }
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newProject.project_name.trim()) {
            toast.error('Project name is required');
            return;
        }

        setLoading(true);
        try {
            const response = await createProject(newProject);
            if (response.data.success) {
                toast.success('Project created successfully!');
                onProjectCreated(response.data.data);
            }
        } catch (error) {
            console.error('Error creating project:', error);
            toast.error('Failed to create project');
        } finally {
            setLoading(false);
        }
    };

    const toggleMember = (userId) => {
        setNewProject(prev => ({
            ...prev,
            members: prev.members.includes(userId)
                ? prev.members.filter(id => id !== userId)
                : [...prev.members, userId]
        }));
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header">
                    <h2>Create New Project</h2>
                    <button className="close-button" onClick={onClose}>×</button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Project Name *</label>
                        <input
                            type="text"
                            value={newProject.project_name}
                            onChange={(e) => setNewProject({ ...newProject, project_name: e.target.value })}
                            placeholder="Enter project name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            value={newProject.description}
                            onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                            placeholder="Project description"
                            rows="3"
                        />
                    </div>

                    {/* ADD STATUS DROPDOWN */}
                    <div className="form-group">
                        <label>Status</label>
                        <select
                            value={newProject.status}
                            onChange={(e) => setNewProject({ ...newProject, status: e.target.value })}
                        >
                            <option value={PROJECT_STATUSES.PLANNING}>Planning</option>
                            <option value={PROJECT_STATUSES.ACTIVE}>Active</option>
                            <option value={PROJECT_STATUSES.ON_HOLD}>On Hold</option>
                            <option value={PROJECT_STATUSES.COMPLETED}>Completed</option>
                        </select>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Start Date</label>
                            <input
                                type="date"
                                value={newProject.start_date}
                                onChange={(e) => setNewProject({ ...newProject, start_date: e.target.value })}
                            />
                        </div>
                        <div className="form-group">
                            <label>Start Time</label>
                            <input
                                type="time"
                                value={newProject.start_time}
                                onChange={(e) => setNewProject({ ...newProject, start_time: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>End Date</label>
                            <input
                                type="date"
                                value={newProject.end_date}
                                onChange={(e) => setNewProject({ ...newProject, end_date: e.target.value })}
                            />
                        </div>
                        <div className="form-group">
                            <label>End Time</label>
                            <input
                                type="time"
                                value={newProject.end_time}
                                onChange={(e) => setNewProject({ ...newProject, end_time: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Team Members</label>
                        <div className="members-selection">
                            {users.map(user => (
                                <div key={user.user_id} className="member-checkbox">
                                    <input
                                        type="checkbox"
                                        id={`user-${user.user_id}`}
                                        checked={newProject.members.includes(user.user_id)}
                                        onChange={() => toggleMember(user.user_id)}
                                    />
                                    <label htmlFor={`user-${user.user_id}`}>
                                        {user.name} ({user.user_email}) - {user.user_role}
                                    </label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-cancel" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Project'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateProjectModal;