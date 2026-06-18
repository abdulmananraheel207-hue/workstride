import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProjects } from '../api/projectApi';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import CreateProjectModal from './CreateProjectModal'; // ADD THIS IMPORT
import '../styles/Projects.css';

const ProjectsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [showProjectModal, setShowProjectModal] = useState(false); // ADD THIS STATE

    const fetchProjects = async () => {
        try {
            setLoading(true);
            const response = await getProjects();
            if (response.data.success) {
                setProjects(response.data.data || []);
            }
        } catch (error) {
            console.error('Error fetching projects:', error);
            toast.error('Failed to load projects');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    // ADD THIS FUNCTION - Check if user can create projects
    const canCreateProjects = () => {
        const seniorRoles = ['ceo', 'cto', 'cfo', 'coo', 'manager', 'director', 'supervisor'];
        return seniorRoles.includes(user?.role?.toLowerCase());
    };

    // ADD THIS FUNCTION - Handle project creation
    const handleProjectCreated = (newProject) => {
        setShowProjectModal(false);
        fetchProjects(); // Refresh the projects list
        toast.success('Project created successfully!');
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'active': return '#10b981';
            case 'completed': return '#3b82f6';
            case 'planning': return '#f59e0b';
            case 'on-hold': return '#ef4444';
            default: return '#6b7280';
        }
    };

    const filteredProjects = projects.filter(project => {
        if (filter === 'all') return true;
        return project.status === filter;
    });

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading projects...</p>
            </div>
        );
    }

    return (
        <div className="projects-page">
            <div className="projects-header">
                <div className="header-content">
                    <h1>Projects</h1>

                </div>
                <div className="header-actions">
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="status-filter"
                    >
                        <option value="all">All Projects</option>
                        <option value="planning">Planning</option>
                        <option value="active">Active</option>
                        <option value="on-hold">On Hold</option>
                        <option value="completed">Completed</option>
                    </select>

                    {/* ADD CREATE PROJECT BUTTON */}
                    {canCreateProjects() && (
                        <button
                            className="btn-primary"
                            onClick={() => setShowProjectModal(true)}
                        >
                            + New Project
                        </button>
                    )}
                </div>
            </div>

            <div className="projects-grid">
                {filteredProjects.length === 0 ? (
                    <div className="no-projects">
                        <div className="no-projects-icon">📁</div>
                        <h3>No projects found</h3>
                        <p>
                            {canCreateProjects()
                                ? "Create your first project to get started"
                                : "No projects available yet"
                            }
                        </p>
                        {canCreateProjects() && (
                            <button
                                className="btn-primary"
                                onClick={() => setShowProjectModal(true)}
                                style={{ marginTop: '16px' }}
                            >
                                Create Your First Project
                            </button>
                        )}
                    </div>
                ) : (
                    filteredProjects.map(project => (
                        <div
                            key={project.project_id}
                            className="project-card"
                            onClick={() => navigate(`/projects/${project.project_id}`)}
                        >
                            <div className="project-header">
                                <h3 className="project-title">{project.project_name}</h3>
                                <span
                                    className="project-status"
                                    style={{ backgroundColor: getStatusColor(project.status) }}
                                >
                                    {project.status}
                                </span>
                            </div>

                            <p className="project-description">
                                {project.description || 'No description provided'}
                            </p>

                            <div className="project-dates">
                                <div className="date-item">
                                    <span className="date-label">Start:</span>
                                    <span className="date-value">
                                        {project.start_date ? new Date(project.start_date).toLocaleDateString() : 'Not set'}
                                        {project.start_time && ` at ${project.start_time}`}
                                    </span>
                                </div>
                                <div className="date-item">
                                    <span className="date-label">End:</span>
                                    <span className="date-value">
                                        {project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Not set'}
                                        {project.end_time && ` at ${project.end_time}`}
                                    </span>
                                </div>
                            </div>

                            <div className="project-footer">
                                <div className="project-meta">
                                    <span className="meta-item">
                                        👥 {project.members?.length || 0} members
                                    </span>
                                    <span className="meta-item">
                                        📋 {project.task_count || 0} tasks
                                    </span>
                                </div>
                                <div className="project-created">
                                    by {project.created_by_name}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* ADD PROJECT CREATION MODAL */}
            {showProjectModal && (
                <CreateProjectModal
                    onClose={() => setShowProjectModal(false)}
                    onProjectCreated={handleProjectCreated}
                />
            )}
        </div>
    );
};

export default ProjectsPage;