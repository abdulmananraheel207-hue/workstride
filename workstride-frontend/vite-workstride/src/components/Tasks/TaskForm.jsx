import React, { useState, useEffect } from "react";
import { createTask, updateTask } from "../../api/taskApi";
import { uploadTaskFile } from "../../api/taskApi";
import { getHierarchy } from "../../api/hierarchyApi";
import { getProjects, getProjectMembers } from "../../api/projectApi"; // ADD getProjectMembers
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import CreateProjectModal from "../../pages/CreateProjectModal";
import '../../styles/TaskForm.css';

const TaskForm = ({ onTaskCreated, onCancel, editingTask }) => {
    const { user } = useAuth();
    const [form, setForm] = useState({
        title: "",
        description: "",
        assigned_to: "",
        priority: "medium",
        start_date: "",
        start_time: "",
        end_date: "",
        end_time: "",
        project_id: "" // ADD PROJECT FIELD
    });
    const [users, setUsers] = useState([]);
    const [projects, setProjects] = useState([]); // ADD PROJECTS STATE
    const [projectMembers, setProjectMembers] = useState([]); // ADD PROJECT MEMBERS STATE
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [showProjectModal, setShowProjectModal] = useState(false); // ADD PROJECT MODAL STATE
    const fileInputRef = React.useRef(null);

    // Populate form when editingTask changes
    useEffect(() => {
        if (editingTask) {
            console.log("Populating form with task:", editingTask);

            // Parse description to extract file info if it exists
            let descriptionWithoutFile = editingTask.description || "";
            let existingFile = null;

            if (descriptionWithoutFile) {
                const fileRegex = /\[FILE:([^:]+):([^\]]+)\]/;
                const match = descriptionWithoutFile.match(fileRegex);

                if (match) {
                    const [, fileUrl, fileName] = match;
                    existingFile = { fileUrl, fileName };
                    descriptionWithoutFile = descriptionWithoutFile.replace(fileRegex, '').trim();
                }
            }

            setForm({
                title: editingTask.title || "",
                description: descriptionWithoutFile,
                assigned_to: editingTask.assigned_to || "",
                priority: editingTask.priority?.toLowerCase() || "medium",
                start_date: editingTask.start_date || "",
                start_time: editingTask.start_time ? editingTask.start_time.substring(0, 5) : "",
                end_date: editingTask.end_date || "",
                end_time: editingTask.end_time ? editingTask.end_time.substring(0, 5) : "",
                project_id: editingTask.project_id || "" // ADD PROJECT ID
            });

            if (existingFile) {
                setSelectedFile({ name: existingFile.fileName });
            }
        } else {
            // Reset form for new task
            setForm({
                title: "",
                description: "",
                assigned_to: "",
                priority: "medium",
                start_date: "",
                start_time: "",
                end_date: "",
                end_time: "",
                project_id: "" // RESET PROJECT ID
            });
            setSelectedFile(null);
            setFilePreview(null);
        }
    }, [editingTask]);

    // Fetch users and projects
    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await getHierarchy();
                const list = Array.isArray(res.data) ? res.data : (res.data.members || []);
                let filtered = list;
                const role = (user?.role || '').toLowerCase();
                if (role && role !== 'ceo' && role !== 'cto' && role !== 'cfo' && role !== 'coo') {
                    const userId = user?.id || user?.user_id;
                    const isSubordinate = (candidate) => {
                        let current = candidate;
                        const seen = new Set();
                        while (current && !seen.has(current.user_id)) {
                            if (current.reports_to === userId) return true;
                            seen.add(current.user_id);
                            current = list.find(x => x.user_id === current.reports_to);
                        }
                        return false;
                    };
                    filtered = list.filter(isSubordinate);
                }
                setUsers(filtered);
            } catch (err) {
                console.error("Error fetching users:", err);
                toast.error("Failed to load team members");
            }
        };
        fetchUsers();

        // ADD PROJECTS FETCH
        fetchProjects();
    }, [user]);

    // Fetch project members when project is selected
    useEffect(() => {
        if (form.project_id) {
            fetchProjectMembers(form.project_id);
        } else {
            // Clear project members when no project is selected
            setProjectMembers([]);
        }
    }, [form.project_id]);

    // ADD PROJECTS FETCH FUNCTION
    const fetchProjects = async () => {
        try {
            const response = await getProjects();
            if (response.data.success) {
                setProjects(response.data.data || []);
            }
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    };

    // ADD PROJECT MEMBERS FETCH FUNCTION
    const fetchProjectMembers = async (projectId) => {
        try {
            const response = await getProjectMembers(projectId);
            if (response.data.success) {
                setProjectMembers(response.data.data || []);

                // If current assigned user is not in project members, reset the assignment
                if (form.assigned_to && !response.data.data.find(member => member.user_id == form.assigned_to)) {
                    setForm(prev => ({ ...prev, assigned_to: "" }));
                }
            }
        } catch (error) {
            console.error('Error fetching project members:', error);
            toast.error('Failed to load project members');
        }
    };

    // ADD PROJECT CREATION HANDLER
    const handleProjectCreated = (newProject) => {
        setShowProjectModal(false);
        fetchProjects(); // Refresh projects list
        setForm(prev => ({ ...prev, project_id: newProject.project_id }));
        toast.success('Project created successfully!');
    };

    // Get assignable users based on project selection
    const getAssignableUsers = () => {
        if (form.project_id && projectMembers.length > 0) {
            return projectMembers;
        }
        return users;
    };

    // File handling functions
    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file) {
            // Check file size (10MB limit)
            if (file.size > 10 * 1024 * 1024) {
                toast.error('File size must be less than 10MB');
                return;
            }

            setSelectedFile(file);

            // Create preview for images
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => setFilePreview(e.target.result);
                reader.readAsDataURL(file);
            } else {
                setFilePreview(null);
            }
        }
    };

    const removeSelectedFile = () => {
        setSelectedFile(null);
        setFilePreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!form.title.trim()) {
            newErrors.title = "Task title is required";
        }

        if (!form.description.trim()) {
            newErrors.description = "Task description is required";
        }

        if (form.end_date && form.start_date) {
            const startDate = new Date(form.start_date);
            const endDate = new Date(form.end_date);

            if (endDate < startDate) {
                newErrors.end_date = "End date cannot be before start date";
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });

        if (errors[name]) {
            setErrors({ ...errors, [name]: "" });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);

        try {
            let fileUrl = null;
            let fileName = null;

            // Upload file first if selected
            if (selectedFile && typeof selectedFile === 'object' && selectedFile.name) {
                setUploading(true);
                try {
                    console.log('📤 Uploading task file:', selectedFile.name);
                    const uploadResult = await uploadTaskFile(selectedFile);

                    if (uploadResult.success) {
                        fileUrl = uploadResult.fileUrl;
                        fileName = uploadResult.fileName;
                        console.log('✅ Task file uploaded successfully:', fileUrl);
                    } else {
                        throw new Error('File upload failed');
                    }
                } catch (uploadError) {
                    console.error('❌ Task file upload error:', uploadError);
                    toast.error('Failed to upload file');
                    return;
                } finally {
                    setUploading(false);
                }
            }

            // Enhanced time handling
            const getTimeWithSeconds = (time) => {
                if (!time) return null;
                if (time.includes(':')) {
                    const parts = time.split(':');
                    if (parts.length === 2) return `${time}:00`;
                    if (parts.length === 3) return time;
                }
                return null;
            };

            const taskData = {
                title: form.title,
                description: form.description,
                assigned_to: form.assigned_to || null,
                priority: form.priority,
                start_date: form.start_date || null,
                start_time: getTimeWithSeconds(form.start_time),
                end_date: form.end_date || null,
                end_time: getTimeWithSeconds(form.end_time),
                project_id: form.project_id || null, // ADD PROJECT ID TO TASK DATA
                fileUrl: fileUrl,
                fileName: fileName
            };

            console.log("📤 Sending task data:", taskData);

            let res;
            if (editingTask) {
                res = await updateTask(editingTask.task_id, taskData);
                toast.success("Task updated successfully!");
            } else {
                res = await createTask(taskData);
                toast.success("Task created successfully!");
            }

            onTaskCreated(res.data);
        } catch (err) {
            const errorMessage = err.response?.data?.error ||
                (editingTask ? "Failed to update task" : "Failed to create task");
            toast.error(errorMessage);
            setErrors({ general: errorMessage });
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="task-form">
            {errors.general && (
                <div className="form-error-alert">
                    {errors.general}
                </div>
            )}

            <div className="form-group">
                <label className="form-label">Task Title *</label>
                <input
                    type="text"
                    name="title"
                    placeholder="Enter task title"
                    value={form.title}
                    onChange={handleChange}
                    className={`form-input ${errors.title ? 'error' : ''}`}
                />
                {errors.title && (
                    <div className="form-error-text">{errors.title}</div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                    name="description"
                    placeholder="Describe the task..."
                    value={form.description}
                    onChange={handleChange}
                    className={`form-input ${errors.description ? 'error' : ''}`}
                    rows={4}
                />
                {errors.description && (
                    <div className="form-error-text">{errors.description}</div>
                )}
            </div>

            {/* ADD PROJECT SELECTION SECTION */}
            <div className="form-group">
                <label className="form-label">Project (Optional)</label>
                <div className="project-selection">
                    <select
                        name="project_id"
                        value={form.project_id}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="">No Project</option>
                        {projects.map(project => (
                            <option key={project.project_id} value={project.project_id}>
                                {project.project_name}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setShowProjectModal(true)}
                    >
                        + New Project
                    </button>
                </div>
                {form.project_id && (
                    <div className="project-info-note">
                        📋 Task will be assigned to project members only
                    </div>
                )}
            </div>

            <div className="form-grid">
                <div className="form-group">
                    <label className="form-label">Assign To</label>
                    <select
                        name="assigned_to"
                        value={form.assigned_to}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="">Select team member</option>
                        {getAssignableUsers().map((u) => (
                            <option key={u.user_id} value={u.user_id}>
                                {u.name || u.user_email} - {u.user_role}
                            </option>
                        ))}
                    </select>
                    {form.project_id && projectMembers.length === 0 && (
                        <div className="form-hint">
                            No members found in this project
                        </div>
                    )}
                </div>

                <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                        name="priority"
                        value={form.priority}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                    </select>
                </div>
            </div>

            <div className="form-grid">
                <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                        type="date"
                        name="start_date"
                        value={form.start_date}
                        onChange={handleChange}
                        className="form-input"
                    />
                </div>
                <div className="form-group">
                    <label className="form-label">Start Time</label>
                    <input
                        type="time"
                        name="start_time"
                        value={form.start_time}
                        onChange={handleChange}
                        className="form-input"
                    />
                </div>
            </div>

            <div className="form-grid">
                <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                        type="date"
                        name="end_date"
                        value={form.end_date}
                        onChange={handleChange}
                        className={`form-input ${errors.end_date ? 'error' : ''}`}
                        min={form.start_date || new Date().toISOString().split('T')[0]}
                    />
                    {errors.end_date && (
                        <div className="form-error-text">{errors.end_date}</div>
                    )}
                </div>
                <div className="form-group">
                    <label className="form-label">End Time</label>
                    <input
                        type="time"
                        name="end_time"
                        value={form.end_time}
                        onChange={handleChange}
                        className="form-input"
                    />
                </div>
            </div>

            {/* File upload section */}
            <div className="form-group">
                <label className="form-label">Attach File (Optional)</label>
                <div className="file-upload-section">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileSelect}
                        style={{ display: 'none' }}
                        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
                    />

                    {!selectedFile ? (
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="file-upload-button"
                        >
                            📎 Choose File
                        </button>
                    ) : (
                        <div className="selected-file-display">
                            <span>📎 {selectedFile.name}</span>
                            <button
                                type="button"
                                onClick={removeSelectedFile}
                                className="remove-file-button"
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {filePreview && (
                        <div className="file-preview">
                            <img src={filePreview} alt="Preview" className="file-preview-image" />
                            <button
                                type="button"
                                onClick={removeSelectedFile}
                                className="remove-preview-button"
                            >
                                Remove
                            </button>
                        </div>
                    )}
                </div>
                <small className="file-help-text">Max file size: 10MB</small>
            </div>

            <div className="button-group">
                <button
                    type="button"
                    onClick={onCancel}
                    className="form-button secondary-button"
                    disabled={loading || uploading}
                >
                    Cancel
                </button>


                <button
                    type="submit"
                    disabled={loading || uploading}
                    className="form-button primary-button"
                >
                    {uploading ? '📤 Uploading...' :
                        loading ? (editingTask ? "Updating..." : "Creating...") :
                            (editingTask ? "Update Task" : "Create Task")}
                </button>
            </div>

            {/* ADD PROJECT CREATION MODAL */}
            {showProjectModal && (
                <CreateProjectModal
                    onClose={() => setShowProjectModal(false)}
                    onProjectCreated={handleProjectCreated}
                />
            )}
        </form>
    );
};

export default TaskForm;