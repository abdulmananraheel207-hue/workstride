import React, { useState } from 'react';
import {
    DndContext,
    closestCenter,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import '../../styles/TaskBoard.css';

// Sortable Task Component
const SortableTask = ({ task, onTaskClick }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: task.task_id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    // Use dedicated file field first, then fallback to parsing description
    const taskFile = task.file || parseDescription(task.description || "").file;

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return '#ef4444';
            case 'urgent': return '#dc2626';
            case 'medium': return '#f59e0b';
            case 'low': return '#10b981';
            default: return '#6b7280';
        }
    };

    const handleTaskClick = (e) => {
        // Prevent task click when clicking on drag handle or file
        if (!e.target.closest('.drag-handle-area') && !e.target.closest('.file-attachment-board')) {
            onTaskClick(task);
        }
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`board-task-card ${isDragging ? 'dragging' : ''}`}
        >
            <div className="task-card-content" onClick={handleTaskClick}>
                <div className="task-card-header">
                    <h4 className="task-card-title">{task.title}</h4>
                    <div className="task-card-badges">
                        <span
                            className="task-priority-dot"
                            style={{ backgroundColor: getPriorityColor(task.priority) }}
                            title={task.priority || 'medium'}
                        />
                        {taskFile && (
                            <span className="file-indicator" title="Has attached file">
                                📎
                            </span>
                        )}
                    </div>
                </div>

                <p className="task-card-description">
                    {task.description ?
                        (task.description.length > 100 ?
                            task.description.substring(0, 100) + '...' :
                            task.description
                        ) :
                        'No description'
                    }
                </p>

                {taskFile && (
                    <div className="task-card-file">
                        <FileDisplayBoard file={taskFile} />
                    </div>
                )}

                <div className="task-card-meta">
                    {task.end_date && (
                        <div className="task-due-date">
                            📅 {new Date(task.end_date).toLocaleDateString()}
                        </div>
                    )}

                    <div className="task-assignee">
                        👤 {task.assigned_to_name || 'Unassigned'}
                    </div>
                </div>
            </div>

            {/* Drag Handle - Separate from content */}
            <div
                className="drag-handle-area"
                title="Drag to move between columns"
                {...attributes}
                {...listeners}
            >
                <div className="drag-handle-dots">
                    <span>•</span>
                    <span>•</span>
                    <span>•</span>
                </div>
            </div>
        </div>
    );
};

// Droppable Column Component
const DroppableColumn = ({ column, tasks, onTaskClick, isOver }) => {
    return (
        <div
            className={`board-column ${isOver ? 'drag-over' : ''}`}
            data-column-id={column.id}
        >
            <div className="column-header" style={{ borderLeftColor: column.color }}>
                <h3 className="column-title">{column.title}</h3>
                <span className="column-count">{tasks.length}</span>
            </div>

            <div className="column-tasks">
                <SortableContext
                    id={column.id}
                    items={tasks.map(t => t.task_id)}
                    strategy={verticalListSortingStrategy}
                >
                    {tasks.map((task) => (
                        <SortableTask
                            key={task.task_id}
                            task={task}
                            onTaskClick={onTaskClick}
                        />
                    ))}
                </SortableContext>

                {tasks.length === 0 && (
                    <div className="empty-column">
                        {isOver ? 'Drop here!' : 'Drag tasks here'}
                    </div>
                )}
            </div>
        </div>
    );
};

// File Display Component for Board View
const FileDisplayBoard = ({ file }) => {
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

    const handleFileClick = (e) => {
        e.stopPropagation();
        try {
            // Handle both full URLs and relative paths
            let fileUrl = file.fileUrl || file.url;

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
            console.log('📤 Opening file:', fullUrl);
            window.open(fullUrl, '_blank');
        } catch (error) {
            console.error('Error opening file:', error);
        }
    };

    return (
        <div className="file-attachment-board" onClick={handleFileClick}>
            <span className="file-icon-board">{getFileIcon(file.fileName || file.name)}</span>
            <span className="file-name-board">{file.fileName || file.name || 'Download file'}</span>
        </div>
    );
};

// Enhanced Parse description to extract file info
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

            // Remove ALL file tags from description
            text = description.replace(pattern, '').trim();
            break;
        }
    }

    return { text, file };
};

const TaskBoard = ({ tasks, onTaskClick, onStatusUpdate }) => {
    const columns = [
        { id: 'pending', title: '📋 To Do', color: '#ef4444' },
        { id: 'in-progress', title: '🔄 In Progress', color: '#f59e0b' },
        { id: 'completed', title: '✅ Completed', color: '#10b981' }
    ];

    const [activeColumn, setActiveColumn] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    );

    const getTasksByStatus = (status) => {
        return tasks.filter(task => (task.status || 'pending') === status);
    };

    const handleDragStart = (event) => {
        const { active } = event;
        const task = tasks.find(t => t.task_id === active.id);
        if (task) {
            setActiveColumn(task.status || 'pending');
        }
    };

    const handleDragOver = (event) => {
        const { over } = event;

        if (!over) return;

        let targetColumnId = null;

        // Check if we're over a column
        const columnElement = over.data?.current?.sortable?.containerId ||
            over.data?.current?.columnId;

        if (columnElement && columns.some(col => col.id === columnElement)) {
            targetColumnId = columnElement;
        }
        // Check if we're over a task (get its container)
        else if (over.data?.current?.sortable?.containerId) {
            targetColumnId = over.data.current.sortable.containerId;
        }
        // Fallback: check the element's data attribute
        else {
            const columnFromAttr = over.getAttribute('data-column-id');
            if (columnFromAttr && columns.some(col => col.id === columnFromAttr)) {
                targetColumnId = columnFromAttr;
            }
        }

        setActiveColumn(targetColumnId);
    };

    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (!over) {
            setActiveColumn(null);
            return;
        }

        const taskId = active.id;

        // Get the target column ID
        let targetColumnId = null;

        // Multiple ways to get the target column
        if (over.data?.current?.sortable?.containerId) {
            targetColumnId = over.data.current.sortable.containerId;
        } else if (over.data?.current?.columnId) {
            targetColumnId = over.data.current.columnId;
        } else {
            const columnFromAttr = over.getAttribute('data-column-id');
            if (columnFromAttr && columns.some(col => col.id === columnFromAttr)) {
                targetColumnId = columnFromAttr;
            }
        }

        // Reset active column
        setActiveColumn(null);

        if (!targetColumnId) {
            console.log('❌ Could not determine target column');
            return;
        }

        // Don't update if dropped in the same column
        const task = tasks.find(t => t.task_id === taskId);
        if (task && task.status === targetColumnId) {
            console.log('✅ Task already in this column');
            return;
        }

        console.log('🔄 Moving task:', taskId, 'to status:', targetColumnId);
        onStatusUpdate(taskId, targetColumnId);
    };

    const handleDragCancel = () => {
        setActiveColumn(null);
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
        >
            <div className="task-board">
                {columns.map(column => (
                    <DroppableColumn
                        key={column.id}
                        column={column}
                        tasks={getTasksByStatus(column.id)}
                        onTaskClick={onTaskClick}
                        isOver={activeColumn === column.id}
                    />
                ))}
            </div>
        </DndContext>
    );
};

export default TaskBoard;