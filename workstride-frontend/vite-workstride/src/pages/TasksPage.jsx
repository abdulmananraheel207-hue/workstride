import { useState, useEffect } from "react";
import TaskList from "../components/Tasks/TaskList";
import TaskBoard from "../components/Tasks/TaskBoard"; // ADD THIS IMPORT
import TaskForm from "../components/Tasks/TaskForm";
import { getTasks } from "../api/taskApi";
import { getHierarchy } from "../api/hierarchyApi";
import { useAuth } from "../context/AuthContext";
import '../styles/Taskspage.css';

function TasksPage() {
    const { user } = useAuth();
    const [showTaskForm, setShowTaskForm] = useState(false);
    const [refreshTasks, setRefreshTasks] = useState(0);
    const [editingTask, setEditingTask] = useState(null);
    const [taskStats, setTaskStats] = useState({
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0
    });
    const [loadingStats, setLoadingStats] = useState(true);
    const [currentView, setCurrentView] = useState('list'); // ADD THIS STATE - 'list' or 'board'
    const [tasks, setTasks] = useState([]); // ADD THIS STATE to share tasks between views

    // Fetch tasks and statistics
    useEffect(() => {
        const fetchTaskData = async () => {
            try {
                const [tasksRes, hierarchyRes] = await Promise.all([
                    getTasks(),
                    getHierarchy()
                ]);

                const tasks = tasksRes.data || [];
                const allMembers = hierarchyRes.data || [];

                // Filter tasks based on user role
                const userRole = user?.role?.toLowerCase();
                const userId = user?.id || user?.user_id;
                const userDepartment = user?.department;

                let filteredTasks = tasks;

                if (userRole === 'ceo') {
                    // CEO sees all tasks
                    filteredTasks = tasks;
                } else if (['cto', 'hod', 'cfo', 'coo', 'manager', 'director', 'supervisor'].includes(userRole)) {
                    // Senior roles see tasks in their department
                    filteredTasks = tasks.filter(task =>
                        task.assigned_user_department?.toLowerCase() === userDepartment?.toLowerCase() ||
                        task.department?.toLowerCase() === userDepartment?.toLowerCase()
                    );
                } else {
                    // Employees see only their tasks
                    filteredTasks = tasks.filter(task =>
                        task.assigned_to === userId ||
                        task.created_by === userId
                    );
                }

                // SET THE SHARED TASKS STATE
                setTasks(filteredTasks);

                // Calculate statistics
                const completedTasks = filteredTasks.filter(task => task.status === 'completed').length;
                const pendingTasks = filteredTasks.filter(task => task.status === 'pending').length;
                const inProgressTasks = filteredTasks.filter(task =>
                    task.status === 'in-progress' ||
                    task.status === 'in progress'
                ).length;

                setTaskStats({
                    totalTasks: filteredTasks.length,
                    completedTasks: completedTasks,
                    pendingTasks: pendingTasks,
                    inProgressTasks: inProgressTasks
                });

            } catch (error) {
                console.error("Error fetching task data:", error);
            } finally {
                setLoadingStats(false);
            }
        };

        fetchTaskData();
    }, [user, refreshTasks]);

    const handleTaskCreated = () => {
        setShowTaskForm(false);
        setEditingTask(null);
        setRefreshTasks(prev => prev + 1);
    };

    const handleEditTask = (task) => {
        console.log("Editing task:", task);
        setEditingTask(task);
        setShowTaskForm(true);
    };

    const handleCancelEdit = () => {
        setShowTaskForm(false);
        setEditingTask(null);
    };

    // ADD THIS: Handle task status updates from board view
    const handleTaskStatusUpdate = async (taskId, newStatus) => {
        try {
            // You'll need to implement this API call
            await updateTask(taskId, { status: newStatus });
            setRefreshTasks(prev => prev + 1); // Refresh both views
        } catch (error) {
            console.error('Failed to update task status:', error);
        }
    };

    // ADD THIS: Handle task deletion
    const handleTaskDelete = async (taskId) => {
        try {
            await deleteTask(taskId);
            setRefreshTasks(prev => prev + 1); // Refresh both views
        } catch (error) {
            console.error('Failed to delete task:', error);
        }
    };

    return (
        <div className="tasks-page">
            <div className="tasks-header">
                <div>
                    <h1>Task Management</h1>
                    <p>Create, assign, and track tasks for your team</p>
                </div>
                <div className="header-actions">
                    {/* ADD VIEW TOGGLE BUTTONS */}
                    <div className="view-toggle">
                        <button
                            className={`toggle-btn ${currentView === 'list' ? 'active' : ''}`}
                            onClick={() => setCurrentView('list')}
                        >
                            📋 List View
                        </button>
                        <button
                            className={`toggle-btn ${currentView === 'board' ? 'active' : ''}`}
                            onClick={() => setCurrentView('board')}
                        >
                            🎯 Board View
                        </button>
                    </div>

                    <button
                        className="create-task-btn"
                        onClick={() => {
                            setEditingTask(null);
                            setShowTaskForm(true);
                        }}
                    >
                        <span className="plus-sign">+</span>
                        New Task
                    </button>
                </div>
            </div>

            {/* Task Statistics Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">📋</div>
                    <div className="stat-content">
                        <h3><strong>{loadingStats ? '-' : taskStats.totalTasks}</strong></h3>
                        <p>Total Tasks</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">✅</div>
                    <div className="stat-content">
                        <h3><strong>{loadingStats ? '-' : taskStats.completedTasks}</strong></h3>
                        <p>Completed</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">⏰</div>
                    <div className="stat-content">
                        <h3><strong>{loadingStats ? '-' : taskStats.pendingTasks}</strong></h3>
                        <p>Pending</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">🔄</div>
                    <div className="stat-content">
                        <h3><strong>{loadingStats ? '-' : taskStats.inProgressTasks}</strong></h3>
                        <p>In Progress</p>
                    </div>
                </div>
            </div>

            {showTaskForm && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>{editingTask ? "Edit Task" : "Create New Task"}</h2>
                            <button
                                className="close-btn"
                                onClick={handleCancelEdit}
                            >
                                ×
                            </button>
                        </div>
                        <TaskForm
                            onTaskCreated={handleTaskCreated}
                            onCancel={handleCancelEdit}
                            editingTask={editingTask}
                        />
                    </div>
                </div>
            )}

            <div className="tasks-content">
                {/* RENDER BOTH VIEWS CONDITIONALLY WITH SHARED DATA */}
                {currentView === 'list' && (
                    <TaskList
                        user={user}
                        refresh={refreshTasks}
                        onEdit={handleEditTask}
                        onDelete={handleTaskDelete}
                        tasks={tasks} // Pass shared tasks
                    />
                )}

                {currentView === 'board' && (
                    <TaskBoard
                        tasks={tasks} // Pass shared tasks
                        onTaskClick={handleEditTask}
                        onStatusUpdate={handleTaskStatusUpdate}
                    />
                )}
            </div>
        </div>
    );
}

export default TasksPage;