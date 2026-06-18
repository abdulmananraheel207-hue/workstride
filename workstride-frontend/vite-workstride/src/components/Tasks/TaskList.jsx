import { useEffect, useState } from "react";
import { getTasks, updateTask, deleteTask } from "../../api/taskApi";
import { getHierarchy } from "../../api/hierarchyApi";
import { toast } from "react-toastify";
import TaskItem from "./TaskItem";
import '../../styles/TaskList.css';
import TaskBoard from "./TaskBoard.jsx";
import TaskDetails from "./TaskDetails.jsx";

const TaskList = ({ user, refresh, onEdit }) => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [taskToDelete, setTaskToDelete] = useState(null);
    const [teamMembers, setTeamMembers] = useState([]);
    const [viewMode, setViewMode] = useState('list'); // Add view mode state
    const [selectedTask, setSelectedTask] = useState(null);
    useEffect(() => {
        fetchTasks();
        fetchTeamMembers();
    }, [refresh]);

    const fetchTasks = async () => {
        try {
            setLoading(true);
            const res = await getTasks();
            const list = Array.isArray(res.data) ? res.data : (res.data.tasks || []);
            setTasks(list);
        } catch (error) {
            console.error("Error fetching tasks:", error);
            toast.error("Failed to load tasks");
        } finally {
            setLoading(false);
        }
    };

    const fetchTeamMembers = async () => {
        try {
            const res = await getHierarchy();
            const list = Array.isArray(res.data) ? res.data : (res.data.members || []);
            setTeamMembers(list);
        } catch (err) {
            console.error("Error fetching team members:", err);
        }
    };

    const handleStatusUpdate = async (taskId, newStatus) => {
        try {
            const updateData = {
                status: newStatus || 'pending'
            };

            await updateTask(taskId, updateData);

            setTasks(prevTasks => {
                const updatedTasks = prevTasks.map(task =>
                    task.task_id === taskId
                        ? { ...task, status: newStatus }
                        : task
                );
                return sortTasksByStatus(updatedTasks);
            });

            toast.success(`Task status updated to ${newStatus}!`);
        } catch (error) {
            console.error("Failed to update task status:", error);
            toast.error("Failed to update task status.");
        }
    };

    const handleDeleteConfirmation = (taskId) => {
        setTaskToDelete(taskId);
    };

    const handleDeleteTask = async () => {
        try {
            await deleteTask(taskToDelete);
            setTasks(tasks.filter(task => task.task_id !== taskToDelete));
            toast.success("Task deleted successfully!");
        } catch (error) {
            console.error("Failed to delete task:", error);
            toast.error("Failed to delete task.");
        } finally {
            setTaskToDelete(null);
        }
    };

    const getStatusOrder = (status) => {
        switch ((status || '').toLowerCase()) {
            case 'pending': return 1;
            case 'in-progress': return 2;
            case 'completed': return 3;
            default: return 4;
        }
    };

    const sortTasksByStatus = (tasksArray) => {
        return [...tasksArray].sort((a, b) => {
            const orderA = getStatusOrder(a.status);
            const orderB = getStatusOrder(b.status);

            if (orderA === orderB) {
                return new Date(b.created_at) - new Date(a.created_at);
            }

            return orderA - orderB;
        });
    };

    const canSeeTask = (task) => {
        const role = (user?.role || '').toLowerCase();
        const userId = user?.id || user?.user_id;

        const isCeo = role === 'ceo';
        const isManagerOrHod = role === 'manager' || role === 'hod' || role === 'cto' || role === 'cfo' || role === 'coo';
        const isRegularEmployee = role === 'employee' || (!isCeo && !isManagerOrHod);

        const isTaskCreator = task.created_by === userId;
        const isTaskAssignee = task.assigned_to === userId;

        if (isCeo) return true;
        if (isManagerOrHod) {
            return task.assigned_user_department === user?.department || isTaskCreator || isTaskAssignee;
        }
        if (isRegularEmployee) {
            return isTaskCreator || isTaskAssignee;
        }

        return false;
    };

    const normalizeStatus = (s) => {
        if (!s) return 'pending';
        const v = String(s).toLowerCase();
        if (v === 'in progress') return 'in-progress';
        return v;
    };

    const handleTaskClick = (task) => {
        setSelectedTask(task);
    };

    const closeTaskDetails = () => {
        setSelectedTask(null);
    };

    const sortedAndFilteredTasks = sortTasksByStatus(
        tasks.filter(canSeeTask).filter(task => {
            return filter === 'all' || normalizeStatus(task.status) === filter;
        })
    );

    const taskCounts = {
        all: tasks.filter(canSeeTask).length,
        pending: tasks.filter(canSeeTask).filter(t => normalizeStatus(t.status) === 'pending').length,
        'in-progress': tasks.filter(canSeeTask).filter(t => normalizeStatus(t.status) === 'in-progress').length,
        completed: tasks.filter(canSeeTask).filter(t => normalizeStatus(t.status) === 'completed').length,
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p className="loading-text">Loading tasks...</p>
            </div>
        );
    }

    return (
        <div className="task-list-page">

            {/* Status Filters - Only show in list view */}
            {viewMode === 'list' && (
                <div className="filter-section">

                    <div className="filter-buttons-row">
                        {['all', 'pending', 'in-progress', 'completed'].map((status) => (
                            <button
                                key={status}
                                className={`filter-button status-filter ${filter === status ? 'active' : ''} ${status}`}
                                onClick={() => setFilter(status)}
                            >
                                {status.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                                <span className="filter-count">
                                    {taskCounts[status]}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}




            {/* Tasks Display - List or Board View */}
            {viewMode === 'list' ? (
                <div className="tasks-container">
                    {sortedAndFilteredTasks.length > 0 ? (
                        sortedAndFilteredTasks.map((task) => (
                            <TaskItem
                                key={task.task_id}
                                task={task}
                                onStatusUpdate={handleStatusUpdate}
                                onDelete={handleDeleteConfirmation}
                                onEdit={onEdit}
                                teamMembers={teamMembers}
                            />
                        ))
                    ) : (
                        <div className="empty-state-card">
                            <div className="empty-state-icon">📝</div>
                            <h3 className="empty-state-title">No tasks found</h3>
                            <p className="empty-state-text">
                                {filter === 'all'
                                    ? "Create your first task to get started!"
                                    : `No ${filter.replace('-', ' ')} tasks at the moment.`
                                }
                            </p>
                        </div>
                    )}
                </div>
            ) : (
                <TaskBoard
                    tasks={sortedAndFilteredTasks}
                    onTaskClick={handleTaskClick}
                    onStatusUpdate={handleStatusUpdate}
                />
            )}

            {/* Task Details Modal - Only for board view clicks */}
            {selectedTask && (
                <TaskDetails
                    task={selectedTask}
                    onClose={closeTaskDetails}
                    onStatusUpdate={handleStatusUpdate}
                    onEdit={onEdit}
                    onDelete={handleDeleteConfirmation}
                />
            )}

            {/* Delete confirmation modal */}
            {taskToDelete && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3 className="modal-title">Confirm Deletion</h3>
                        <p className="modal-message">Are you sure you want to permanently delete this task? This action cannot be undone.</p>
                        <div className="modal-actions">
                            <button
                                onClick={() => setTaskToDelete(null)}
                                className="modal-button modal-cancel-button"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDeleteTask}
                                className="modal-button modal-delete-button"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
};

export default TaskList;