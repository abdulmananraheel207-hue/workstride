import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getProject, updateProjectStatus, deleteProject } from '../api/projectApi';
import { updateTask, deleteTask } from '../api/taskApi';
import { toast } from 'react-toastify';
import { getPriorityColor } from '../api/taskApi';
import EditProjectModal from './EditProjectModal';
import TaskDetails from '../components/Tasks/TaskDetails';
import '../styles/Projects.css';

const ProjectDetailsPage = () => {
    const { projectId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);
    const [showTaskDetails, setShowTaskDetails] = useState(false);

    const fetchProject = async () => {
        try {
            setLoading(true);
            const response = await getProject(projectId);
            if (response.data.success) {
                setProject(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching project:', error);
            toast.error('Failed to load project');
            navigate('/projects');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (projectId) {
            fetchProject();
        }
    }, [projectId]);

    // Task Handlers
    const handleTaskClick = (task) => {
        setSelectedTask(task);
        setShowTaskDetails(true);
    };

    const handleTaskStatusUpdate = async (taskId, newStatus) => {
        try {
            const response = await updateTask(taskId, { status: newStatus });
            if (response.data.success) {
                toast.success('Task status updated successfully!');

                // Update the task in local state
                setProject(prev => ({
                    ...prev,
                    tasks: prev.tasks.map(task =>
                        task.task_id === taskId
                            ? { ...task, status: newStatus }
                            : task
                    )
                }));

                // Also update the selected task if it's the same one
                if (selectedTask && selectedTask.task_id === taskId) {
                    setSelectedTask(prev => ({ ...prev, status: newStatus }));
                }
            }
        } catch (error) {
            console.error('Error updating task status:', error);
            toast.error('Failed to update task status');
        }
    };

    const handleTaskEdit = (task) => {
        setShowTaskDetails(false);
        // Navigate to edit task page
        navigate('/tasks', {
            state: {
                editTask: task,
                projectId: project.project_id
            }
        });
    };

    const handleTaskDelete = async (taskId) => {
        if (window.confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
            try {
                const response = await deleteTask(taskId);
                if (response.data.success) {
                    toast.success('Task deleted successfully!');

                    // Remove task from local state
                    setProject(prev => ({
                        ...prev,
                        tasks: prev.tasks.filter(task => task.task_id !== taskId)
                    }));

                    setShowTaskDetails(false);
                    setSelectedTask(null);
                }
            } catch (error) {
                console.error('Error deleting task:', error);
                toast.error('Failed to delete task');
            }
        }
    };

    const handleTaskDetailsClose = () => {
        setShowTaskDetails(false);
        setSelectedTask(null);
    };

    // Project Handlers
    const handleStatusChange = async (newStatus) => {
        try {
            const response = await updateProjectStatus(projectId, newStatus);
            if (response.data.success) {
                toast.success(`Project status updated to ${newStatus}`);
                setProject(prev => ({ ...prev, status: newStatus }));
            }
        } catch (error) {
            console.error('Error updating project status:', error);
            toast.error('Failed to update project status');
        }
    };

    const handleProjectUpdated = (updatedProject) => {
        setProject(updatedProject);
        setShowEditModal(false);
    };

    const handleDeleteProject = async () => {
        if (window.confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
            try {
                const response = await deleteProject(projectId);
                if (response.data.success) {
                    toast.success('Project deleted successfully');
                    navigate('/projects');
                }
            } catch (error) {
                console.error('Error deleting project:', error);
                toast.error('Failed to delete project');
            }
        }
    };

    const handleCreateTask = () => {
        navigate('/tasks', { state: { projectId: project.project_id } });
    };

    // Permission Checks
    const canEditProject = () => {
        if (!project || !user) return false;
        const seniorRoles = ['ceo', 'cto', 'cfo', 'coo', 'manager', 'director', 'supervisor'];
        return seniorRoles.includes(user.role?.toLowerCase()) || project.created_by === user.id;
    };

    const canDeleteProject = () => {
        if (!project || !user) return false;
        const seniorRoles = ['ceo', 'cto', 'cfo', 'coo'];
        return seniorRoles.includes(user.role?.toLowerCase()) || project.created_by === user.id;
    };

    const getProjectStatusColor = (status) => {
        switch (status) {
            case 'active': return '#10b981';
            case 'completed': return '#3b82f6';
            case 'planning': return '#f59e0b';
            case 'on-hold': return '#ef4444';
            default: return '#6b7280';
        }
    };

    // Group tasks by status for board view
    const getTasksByStatus = () => {
        if (!project.tasks) return {};

        return {
            'pending': project.tasks.filter(task => task.status === 'pending' || task.status === 'Pending'),
            'in-progress': project.tasks.filter(task => task.status === 'in-progress' || task.status === 'In Progress'),
            'completed': project.tasks.filter(task => task.status === 'completed' || task.status === 'Completed')
        };
    };

    const getStatusDisplayName = (status) => {
        switch (status) {
            case 'pending': return 'Pending';
            case 'in-progress': return 'In Progress';
            case 'completed': return 'Completed';
            default: return status;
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

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading project...</p>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="error-container">
                <h2>Project not found</h2>
                <button onClick={() => navigate('/projects')} className="btn-primary">
                    Back to Projects
                </button>
            </div>
        );
    }

    const tasksByStatus = getTasksByStatus();

    return (
        <div className="project-details-page">
            <div className="project-details-header">
                <button onClick={() => navigate('/projects')} className="back-button">
                    ← Back to Projects
                </button>
                <div className="header-content">
                    <div className="project-title-section">
                        <h1>{project.project_name}</h1>
                        <div className="project-meta">
                            <span
                                className="project-status"
                                style={{ backgroundColor: getProjectStatusColor(project.status) }}
                            >
                                {project.status}
                            </span>
                            <span className="project-created">
                                Created by {project.created_by_name}
                            </span>
                        </div>
                    </div>

                    <div className="project-actions">
                        {canEditProject() && (
                            <>
                                <button
                                    className="btn-secondary"
                                    onClick={() => setShowEditModal(true)}
                                >
                                    Edit Project
                                </button>

                                <div className="status-dropdown">
                                    <select
                                        value={project.status}
                                        onChange={(e) => handleStatusChange(e.target.value)}
                                        className="status-select"
                                        style={{ borderColor: getProjectStatusColor(project.status) }}
                                    >
                                        <option value="planning">Planning</option>
                                        <option value="active">Active</option>
                                        <option value="on-hold">On Hold</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </div>
                            </>
                        )}

                        {canDeleteProject() && (
                            <button
                                className="btn-danger"
                                onClick={handleDeleteProject}
                            >
                                Delete Project
                            </button>
                        )}
                    </div>
                </div>
                <p className="project-description">{project.description || 'No description provided'}</p>
            </div>

            <div className="project-tabs">
                <button
                    className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    Overview
                </button>
                <button
                    className={`tab-button ${activeTab === 'tasks' ? 'active' : ''}`}
                    onClick={() => setActiveTab('tasks')}
                >
                    Tasks ({project.tasks?.length || 0})
                </button>
                <button
                    className={`tab-button ${activeTab === 'members' ? 'active' : ''}`}
                    onClick={() => setActiveTab('members')}
                >
                    Members ({project.members?.length || 0})
                </button>
            </div>

            <div className="tab-content">
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        <div className="info-grid">
                            <div className="info-card">
                                <h4>Project Details</h4>
                                <div className="detail-item">
                                    <span className="label">Created by:</span>
                                    <span className="value">{project.created_by_name}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Start Date:</span>
                                    <span className="value">
                                        {project.start_date ? new Date(project.start_date).toLocaleDateString() : 'Not set'}
                                        {project.start_time && ` at ${project.start_time}`}
                                    </span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">End Date:</span>
                                    <span className="value">
                                        {project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Not set'}
                                        {project.end_time && ` at ${project.end_time}`}
                                    </span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Created on:</span>
                                    <span className="value">
                                        {new Date(project.created_at).toLocaleDateString()}
                                    </span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Last Updated:</span>
                                    <span className="value">
                                        {new Date(project.updated_at).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>

                            <div className="info-card">
                                <h4>Progress</h4>
                                <div className="progress-stats">
                                    <div className="stat">
                                        <span className="stat-number">{project.tasks?.length || 0}</span>
                                        <span className="stat-label">Total Tasks</span>
                                    </div>
                                    <div className="stat">
                                        <span className="stat-number">
                                            {tasksByStatus.completed?.length || 0}
                                        </span>
                                        <span className="stat-label">Completed</span>
                                    </div>
                                    <div className="stat">
                                        <span className="stat-number">
                                            {tasksByStatus['in-progress']?.length || 0}
                                        </span>
                                        <span className="stat-label">In Progress</span>
                                    </div>
                                    <div className="stat">
                                        <span className="stat-number">
                                            {tasksByStatus.pending?.length || 0}
                                        </span>
                                        <span className="stat-label">Pending</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'tasks' && (
                    <div className="tasks-tab">
                        <div className="tasks-header">
                            <h3>Project Tasks ({project.tasks?.length || 0})</h3>
                            <button
                                className="btn-primary"
                                onClick={handleCreateTask}
                            >
                                + Add Task to Project
                            </button>
                        </div>

                        {project.tasks && project.tasks.length > 0 ? (
                            <div className="tasks-board">
                                {['pending', 'in-progress', 'completed'].map(status => (
                                    <div key={status} className="status-column">
                                        <div className="column-header">
                                            <h4 className="column-title">
                                                {getStatusDisplayName(status)}
                                            </h4>
                                            <span className="column-count">
                                                {tasksByStatus[status]?.length || 0}
                                            </span>
                                        </div>
                                        <div className="tasks-list">
                                            {tasksByStatus[status]?.map(task => (
                                                <div
                                                    key={task.task_id}
                                                    className="task-card"
                                                    onClick={() => handleTaskClick(task)}
                                                >
                                                    <div className="task-card-header">
                                                        <h5 className="task-card-title">{task.title}</h5>
                                                        <span
                                                            className="priority-indicator"
                                                            style={{ backgroundColor: getPriorityColor(task.priority) }}
                                                        ></span>
                                                    </div>

                                                    <p className="task-card-description">
                                                        {task.description ?
                                                            (task.description.length > 100
                                                                ? `${task.description.substring(0, 100)}...`
                                                                : task.description
                                                            )
                                                            : 'No description'
                                                        }
                                                    </p>

                                                    <div className="task-card-meta">
                                                        <div className="task-assignee">
                                                            <span className="assignee-label">
                                                                {task.assigned_user_name || 'Unassigned'}
                                                            </span>
                                                        </div>

                                                        <div className="task-dates">
                                                            {task.end_date && (
                                                                <span className="due-date">
                                                                    Due: {new Date(task.end_date).toLocaleDateString()}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {task.fileUrl && (
                                                        <div className="task-attachment-indicator">
                                                            📎
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="no-tasks">
                                <div className="no-tasks-icon">📋</div>
                                <h4>No tasks in this project yet</h4>
                                <p>Create the first task to get started with your project</p>
                                <button
                                    className="btn-primary"
                                    onClick={handleCreateTask}
                                >
                                    Create First Task
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'members' && (
                    <div className="members-tab">
                        <h3>Project Members ({project.members?.length || 0})</h3>
                        <div className="members-list">
                            {project.members && project.members.length > 0 ? (
                                project.members.map(member => (
                                    <div key={member.user_id} className="member-item">
                                        <div className="member-avatar">
                                            {member.name ? member.name.charAt(0).toUpperCase() : 'U'}
                                        </div>
                                        <div className="member-info">
                                            <h4>{member.name}</h4>
                                            <p>{member.user_email}</p>
                                            <span className="member-role">
                                                {member.user_role}
                                                {member.project_role === 'manager' && (
                                                    <span className="project-role-badge"> • Project Manager</span>
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="no-members">
                                    <p>No members in this project.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Edit Project Modal */}
            {showEditModal && (
                <EditProjectModal
                    project={project}
                    onClose={() => setShowEditModal(false)}
                    onProjectUpdated={handleProjectUpdated}
                />
            )}

            {/* Task Details Modal */}
            {showTaskDetails && selectedTask && (
                <TaskDetails
                    task={selectedTask}
                    onClose={handleTaskDetailsClose}
                    onStatusUpdate={handleTaskStatusUpdate}
                    onEdit={handleTaskEdit}
                    onDelete={handleTaskDelete}
                />
            )}
        </div>
    );
};

export default ProjectDetailsPage;