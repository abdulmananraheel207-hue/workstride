import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getUnreadCount } from '../../api/chatApi';
import '../../styles/Sidebar.css';

const Sidebar = () => {
    const location = useLocation();
    const [isExpanded, setIsExpanded] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);

    const menuItems = [
        { path: '/dashboard', icon: '🏠', label: 'Dashboard' },
        { path: '/tasks', icon: '📋', label: 'Tasks' },
        { path: '/hierarchy', icon: '👥', label: 'Team' },
        { path: '/mynotes', icon: '📝', label: 'My Notes' },
        { path: '/announcements', icon: '📢', label: 'Announcements' },
        { path: '/projects', icon: '📁', label: 'Projects' },
        { path: '/chat', icon: '💬', label: 'Team Chat' },
    ];


    useEffect(() => {
        const fetchUnreadCount = async () => {
            try {
                const response = await getUnreadCount();
                setUnreadCount(response.data.total);
            } catch (error) {
                console.error('Error fetching unread count:', error);
            }
        };

        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 3000); // Check every 3 seconds instead of 15
        return () => clearInterval(interval);
    }, []);

    const handleMouseEnter = () => {
        setIsExpanded(true);
    };

    const handleMouseLeave = () => {
        setIsExpanded(false);
    };

    return (
        <aside
            className={`sidebar ${isExpanded ? 'expanded' : 'collapsed'}`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <Link
                        key={item.path}
                        to={item.path}
                        className={`sidebar-item ${location.pathname === item.path ? 'active' : ''}`}
                        data-tooltip={!isExpanded ? item.label : ''}
                    >
                        <span className="sidebar-icon">
                            {item.icon}
                            {item.path === '/chat' && unreadCount > 0 && (
                                <span className="sidebar-badge">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </span>
                        <span className="sidebar-label">
                            {item.label}
                            {item.path === '/chat' && unreadCount > 0 && (
                                <span className="sidebar-label-badge">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </span>
                    </Link>
                ))}
            </nav>
        </aside>
    );
};

export default Sidebar;