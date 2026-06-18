import React, { useState, useEffect } from 'react';
import { updateProject, getCompanyUsers } from '../api/projectApi';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const EditProjectModal = ({ project, onClose, onProjectUpdated }) => {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editedProject, setEditedProject] = useState({
        project_name: '',
        description: '',
        start_date: '',
        start_time: '',
        end_date: '',
        end_time: '',
        members: []
    });

    useEffect(() => {
        if (project) {
            setEditedProject({
                project_name: project.project_name || '',
                description: project.description || '',
                start_date: project.start_date || '',
                start_time: project.start_time || '',
                end_date: project.end_date || '',
                end_time: project.end_time || '',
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
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!editedProject.project_name.trim()) {
            toast.error('Project name is required');
            return;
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
            toast.error('Failed to update project');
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

    if (!project) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content">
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

                    <div className="form-row">
                        <div className="form-group">
                            <label>Start Date</label>
                            <input
                                type="date"
                                value={editedProject.start_date}
                                onChange={(e) => setEditedProject({ ...editedProject, start_date: e.target.value })}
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
                            <label>End Date</label>
                            <input
                                type="date"
                                value={editedProject.end_date}
                                onChange={(e) => setEditedProject({ ...editedProject, end_date: e.target.value })}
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

                    <div className="form-group">
                        <label>Team Members</label>
                        <div className="members-selection">
                            {users.map(user => (
                                <div key={user.user_id} className="member-checkbox">
                                    <input
                                        type="checkbox"
                                        id={`edit-user-${user.user_id}`}
                                        checked={editedProject.members.includes(user.user_id)}
                                        onChange={() => toggleMember(user.user_id)}
                                    />
                                    <label htmlFor={`edit-user-${user.user_id}`}>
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
                            {loading ? 'Updating...' : 'Update Project'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditProjectModal;