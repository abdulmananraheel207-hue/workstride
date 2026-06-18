import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getTasks } from "../api/taskApi";
import { getHierarchy } from "../api/hierarchyApi";
import { getProjects } from "../api/projectApi";
import TaskPieChart from "./TaskPieChart";
import '../styles/Dashboard.css';
import { useNavigate } from 'react-router-dom';
import { extractNameFromEmail } from "../utils/helpers";

function DashboardPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        teamMembers: 0
    });
    const [chartData, setChartData] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                console.log('🔄 Starting dashboard data fetch...');

                // Fetch all data
                const [tasksRes, hierarchyRes] = await Promise.all([
                    getTasks(),
                    getHierarchy()
                ]);

                const tasks = tasksRes.data || [];
                const allMembers = hierarchyRes.data || [];

                // Handle projects data safely
                let projects = [];
                try {
                    const projectsRes = await getProjects();

                    // Access the correct data structure from backend
                    if (projectsRes.data && projectsRes.data.success && Array.isArray(projectsRes.data.data)) {
                        projects = projectsRes.data.data;
                    } else if (Array.isArray(projectsRes.data)) {
                        projects = projectsRes.data;
                    }

                    console.log('🎯 Projects found:', projects.length);

                } catch (projectsError) {
                    console.log('⚠️ Projects API not available, using empty array');
                    projects = [];
                }

                // Project stats for the stat cards
                const completedProjects = projects.filter(project =>
                    project.status === 'completed' ||
                    project.status === 'done' ||
                    project.status === 'finished' ||
                    project.status === 'Completed'
                ).length;

                const activeProjects = projects.filter(project =>
                    project.status === 'active' ||
                    project.status === 'in-progress' ||
                    project.status === 'in progress' ||
                    project.status === 'ongoing' ||
                    project.status === 'Active' ||
                    project.status === 'In Progress'
                ).length;

                setStats({
                    totalProjects: projects.length,
                    activeProjects: activeProjects,
                    completedProjects: completedProjects,
                    teamMembers: allMembers.length
                });

                // FIXED CHART DATA LOGIC FOR ALL USER ROLES
                const role = user?.role?.toLowerCase();
                const userId = user?.id || user?.user_id;
                const userDepartment = user?.department;

                console.log('🔍 USER INFO:', { role, userId, userDepartment });

                let dataForCharts = {};

                if (role === 'ceo') {
                    // CEO: Departments & Tasks by Department
                    const normalizeDepartment = (dept) => {
                        if (!dept) return 'Unassigned';
                        const normalized = dept.toString().toLowerCase().trim();
                        const departmentMap = {
                            'dev': 'development',
                            'devel': 'development',
                            'develop': 'development',
                            'tech': 'technology',
                            'it': 'technology',
                            'hr': 'human resources',
                            'marketing': 'marketing',
                            'sales': 'sales',
                            'finance': 'finance',
                            'operations': 'operations',
                            'support': 'support',
                            'executive': 'executive',
                            'management': 'executive'
                        };
                        return departmentMap[normalized] || normalized;
                    };

                    const formatDepartmentName = (dept) => {
                        if (dept === 'unassigned') return 'Unassigned';
                        return dept.split(' ')
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                            .join(' ');
                    };

                    // Get all unique departments from members (normalized)
                    const departmentsInCompany = {};
                    allMembers.forEach(member => {
                        const rawDept = member.department || 'Unassigned';
                        const normalizedDept = normalizeDepartment(rawDept);
                        const displayDept = formatDepartmentName(normalizedDept);
                        departmentsInCompany[displayDept] = (departmentsInCompany[displayDept] || 0) + 1;
                    });

                    // Count tasks by department with normalized names
                    const tasksByDepartment = {};
                    tasks.forEach(task => {
                        let department = 'Unassigned';

                        if (task.assigned_user_department) {
                            const normalizedDept = normalizeDepartment(task.assigned_user_department);
                            department = formatDepartmentName(normalizedDept);
                        } else if (task.department) {
                            const normalizedDept = normalizeDepartment(task.department);
                            department = formatDepartmentName(normalizedDept);
                        } else {
                            const assignedUser = allMembers.find(member =>
                                member.user_id === task.assigned_to
                            );
                            if (assignedUser?.department) {
                                const normalizedDept = normalizeDepartment(assignedUser.department);
                                department = formatDepartmentName(normalizedDept);
                            }
                        }

                        tasksByDepartment[department] = (tasksByDepartment[department] || 0) + 1;
                    });

                    dataForCharts = {
                        departments: departmentsInCompany,
                        tasksByDepartment: tasksByDepartment
                    };

                } else if (['cto', 'hod', 'cfo', 'coo', 'manager', 'director', 'supervisor'].includes(role)) {
                    // FIXED: Senior roles - Task status in their department
                    console.log('🔍 SENIOR ROLE:', role, 'DEPARTMENT:', userDepartment);

                    // Get tasks for the user's department
                    const departmentTasks = tasks.filter(task => {
                        const taskDept = task.assigned_user_department || task.department;
                        console.log('🔍 Task:', task.title, 'Department:', taskDept, 'User Department:', userDepartment);

                        // Handle case where either department might be null/undefined
                        if (!taskDept || !userDepartment) return false;

                        return taskDept.toLowerCase() === userDepartment.toLowerCase();
                    });

                    console.log('🔍 DEPARTMENT TASKS FOUND:', departmentTasks.length);

                    // Count tasks by status for the department
                    const taskStatusData = {
                        'pending': 0,
                        'in-progress': 0,
                        'completed': 0,
                        'overdue': 0
                    };

                    departmentTasks.forEach(task => {
                        const status = task.status?.toLowerCase() || 'pending';

                        // Map various status names to standard ones
                        if (status.includes('complete') || status === 'done') {
                            taskStatusData['completed']++;
                        } else if (status.includes('progress') || status === 'in-progress') {
                            taskStatusData['in-progress']++;
                        } else if (status.includes('overdue') || status === 'late') {
                            taskStatusData['overdue']++;
                        } else {
                            taskStatusData['pending']++;
                        }
                    });

                    // Remove statuses with 0 counts for cleaner chart
                    Object.keys(taskStatusData).forEach(status => {
                        if (taskStatusData[status] === 0) {
                            delete taskStatusData[status];
                        }
                    });

                    console.log('🔍 FINAL TASK STATUS DATA:', taskStatusData);
                    dataForCharts = {
                        taskStatus: taskStatusData
                    };

                } else {
                    // FIXED: Employee - Their personal task status
                    console.log('🔍 EMPLOYEE:', userId, 'FETCHING PERSONAL TASKS');

                    // Get tasks assigned to or created by the employee
                    const myTasks = tasks.filter(task => {
                        const isAssigned = task.assigned_to === userId;
                        const isCreated = task.created_by === userId;
                        console.log('🔍 Task:', task.title, 'Assigned to me:', isAssigned, 'Created by me:', isCreated);
                        return isAssigned || isCreated;
                    });

                    console.log('🔍 MY TASKS FOUND:', myTasks.length);

                    // Count tasks by status for the employee
                    const myTaskStatus = {
                        'pending': 0,
                        'in-progress': 0,
                        'completed': 0,
                        'overdue': 0
                    };

                    myTasks.forEach(task => {
                        const status = task.status?.toLowerCase() || 'pending';

                        // Map various status names to standard ones
                        if (status.includes('complete') || status === 'done') {
                            myTaskStatus['completed']++;
                        } else if (status.includes('progress') || status === 'in-progress') {
                            myTaskStatus['in-progress']++;
                        } else if (status.includes('overdue') || status === 'late') {
                            myTaskStatus['overdue']++;
                        } else {
                            myTaskStatus['pending']++;
                        }
                    });

                    // Remove statuses with 0 counts for cleaner chart
                    Object.keys(myTaskStatus).forEach(status => {
                        if (myTaskStatus[status] === 0) {
                            delete myTaskStatus[status];
                        }
                    });

                    console.log('🔍 FINAL MY TASK STATUS DATA:', myTaskStatus);
                    dataForCharts = {
                        myTasks: myTaskStatus
                    };
                }

                console.log('📊 FINAL CHART DATA:', dataForCharts);
                setChartData(dataForCharts);

            } catch (error) {
                console.error("Error fetching dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, [user]);

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
            </div>
        );
    }

    const userRole = user?.role?.toLowerCase();
    const userDepartment = user?.department;

    return (
        <div className="dashboard-page">
            <div className="dashboard-header">
                <h1>Welcome back, {extractNameFromEmail(user.email)}!</h1>
                <p className="dashboard-subtitle">
                    {userRole === 'ceo'
                        ? "Here's an overview of the entire company."
                        : ['cto', 'hod', 'cfo', 'coo', 'manager', 'director', 'supervisor'].includes(userRole)
                            ? `Here's the overview for ${userDepartment} department.`
                            : "Here's your personal task overview."
                    }
                </p>
            </div>

            {/* Project Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">📁</div>
                    <div className="stat-content">
                        <h3><strong>{stats.totalProjects}</strong></h3>
                        <p>Total Projects</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">🚀</div>
                    <div className="stat-content">
                        <h3><strong>{stats.activeProjects}</strong></h3>
                        <p>Active Projects</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">✅</div>
                    <div className="stat-content">
                        <h3><strong>{stats.completedProjects}</strong></h3>
                        <p>Completed Projects</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">👥</div>
                    <div className="stat-content">
                        <h3><strong>{stats.teamMembers}</strong></h3>
                        <p>Team Members</p>
                    </div>
                </div>
            </div>

            <div className="dashboard-content">
                <div className="task-charts-container">
                    {/* CEO Dashboard - Departments & Tasks by Department */}
                    {userRole === 'ceo' && (
                        <>
                            <div className="pie-charts-grid">
                                <TaskPieChart
                                    title="Departments in Company"
                                    data={chartData.departments}
                                />
                                <TaskPieChart
                                    title="Tasks by Department"
                                    data={chartData.tasksByDepartment}
                                />
                            </div>

                            {/* Department Summary */}
                            <div className="department-summary">
                                <h3>Department Overview</h3>
                                <div className="summary-grid">
                                    {Object.entries(chartData.departments || {}).map(([dept, memberCount]) => (
                                        <div key={dept} className="summary-card">
                                            <h4>{dept}</h4>
                                            <p><strong>{memberCount}</strong> members</p>
                                            <p><strong>{chartData.tasksByDepartment?.[dept] || 0}</strong> tasks</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Senior Roles Dashboard - Task status in their department */}
                    {['cto', 'hod', 'cfo', 'coo', 'manager', 'director', 'supervisor'].includes(userRole) && (
                        <>
                            <div className="pie-charts-grid single-chart">
                                <TaskPieChart
                                    title={`Task Status in ${userDepartment}`}
                                    data={chartData.taskStatus}
                                />
                            </div>

                            {/* Department Stats */}
                            <div className="department-stats">
                                <h3>{userDepartment} Department Stats</h3>
                                <div className="stats-cards">
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {Object.values(chartData.taskStatus || {}).reduce((sum, val) => sum + val, 0)}
                                        </span>
                                        <span className="stat-mini-label">Total Tasks</span>
                                    </div>
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {chartData.taskStatus?.['completed'] || 0}
                                        </span>
                                        <span className="stat-mini-label">Completed</span>
                                    </div>
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {chartData.taskStatus?.['pending'] || 0}
                                        </span>
                                        <span className="stat-mini-label">Pending</span>
                                    </div>
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {chartData.taskStatus?.['in-progress'] || 0}
                                        </span>
                                        <span className="stat-mini-label">In Progress</span>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Employee Dashboard */}
                    {!['ceo', 'cto', 'hod', 'cfo', 'coo', 'manager', 'director', 'supervisor'].includes(userRole) && (
                        <>
                            <div className="pie-charts-grid single-chart">
                                <TaskPieChart
                                    title="My Task Status"
                                    data={chartData.myTasks}
                                />
                            </div>

                            {/* Personal Stats */}
                            <div className="personal-stats">
                                <h3>My Task Summary</h3>
                                <div className="stats-cards">
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {Object.values(chartData.myTasks || {}).reduce((sum, val) => sum + val, 0)}
                                        </span>
                                        <span className="stat-mini-label">Total Tasks</span>
                                    </div>
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {chartData.myTasks?.['completed'] || 0}
                                        </span>
                                        <span className="stat-mini-label">Completed</span>
                                    </div>
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {chartData.myTasks?.['pending'] || 0}
                                        </span>
                                        <span className="stat-mini-label">Pending</span>
                                    </div>
                                    <div className="stat-mini-card">
                                        <span className="stat-mini-value">
                                            {chartData.myTasks?.['in-progress'] || 0}
                                        </span>
                                        <span className="stat-mini-label">In Progress</span>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default DashboardPage;