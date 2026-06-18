import React, { useState, useEffect, useRef } from 'react';
import {
    getChatMessages,
    sendChatMessage,
    getUserChatDepartments,
    getUnreadCount,
    getUsers,
    getPrivateMessages,
    sendPrivateMessage,
    markMessagesAsRead
} from '../api/chatApi';
import { uploadFile } from '../api/uploadApi';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import '../styles/ChatPage.css';

const ChatPage = () => {
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [departments, setDepartments] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedChat, setSelectedChat] = useState({ type: 'department', id: '', name: '' });
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [hasNewMessages, setHasNewMessages] = useState(false);
    const fileInputRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const lastMessageCountRef = useRef(0);

    // Fetch departments and users
    useEffect(() => {
        fetchUserDepartments();
        fetchUsers();
        fetchUnreadCount();
    }, []);

    // Fetch messages when selected chat changes
    useEffect(() => {
        if (selectedChat.id) {
            fetchMessages();
            markCurrentChatAsRead();
            const interval = setInterval(fetchMessages, 3000);
            return () => clearInterval(interval);
        }
    }, [selectedChat]);

    // Check for new messages and update badge
    useEffect(() => {
        if (messages.length > 0) {
            // Check if new messages arrived
            if (messages.length > lastMessageCountRef.current && !isChatActive()) {
                setHasNewMessages(true);
            }
            lastMessageCountRef.current = messages.length;
        }
    }, [messages]);

    // Fetch unread count for sidebar badge
    const fetchUnreadCount = async () => {
        try {
            const response = await getUnreadCount();
            setUnreadCount(response.data.total);
        } catch (error) {
            console.error('Error fetching unread count:', error);
        }
    };

    // Mark current chat as read
    const markCurrentChatAsRead = async () => {
        if (selectedChat.type === 'department' && selectedChat.id) {
            try {
                await markMessagesAsRead(selectedChat.id);
                setHasNewMessages(false);
                fetchUnreadCount(); // Update sidebar badge
            } catch (error) {
                console.error('Error marking messages as read:', error);
            }
        }
    };

    // Check if chat is active (user is viewing the chat)
    const isChatActive = () => {
        return document.visibilityState === 'visible' &&
            window.location.pathname === '/chat';
    };

    // Listen for page visibility changes
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && hasNewMessages) {
                markCurrentChatAsRead();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [hasNewMessages, selectedChat]);

    const fetchUserDepartments = async () => {
        try {
            const res = await getUserChatDepartments();
            setDepartments(res.data);
            if (res.data.length > 0) {
                setSelectedChat({ type: 'department', id: res.data[0], name: res.data[0] });
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Failed to load departments');
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await getUsers();
            setUsers(res.data.filter(u => u.id !== user.id));
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const fetchMessages = async () => {
        if (!selectedChat.id) return;
        try {
            let res;
            if (selectedChat.type === 'department') {
                res = await getChatMessages(selectedChat.id);
            } else {
                res = await getPrivateMessages(selectedChat.id);
            }
            setMessages(res.data);

            // Auto-mark as read if user is actively viewing
            if (isChatActive() && res.data.length > 0) {
                markCurrentChatAsRead();
            }
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const handleChatSelect = (chat) => {
        console.log('🔍 Chat selected:', chat);
        setSelectedChat(chat);
        setSelectedFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        // Mark department chats as read when selected
        if (chat.type === 'department') {
            console.log('📝 Marking department as read:', chat.id);
            markMessagesAsRead(chat.id)
                .then(() => {
                    console.log('✅ Department marked as read');
                })
                .catch(error => {
                    console.error('❌ Error marking department as read:', error);
                });
        } else {
            // Mark private messages as read
            console.log('📝 Marking private messages as read');
            markMessagesAsRead('private_messages')
                .then(() => {
                    console.log('✅ Private messages marked as read');
                })
                .catch(error => {
                    console.error('❌ Error marking private messages as read:', error);
                });
        }
    };

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) {
                toast.error('File size must be less than 10MB');
                return;
            }
            setSelectedFile(file);
            if (!newMessage.trim()) {
                setNewMessage(`File: ${file.name}`);
            }
        }
    };

    const removeSelectedFile = () => {
        setSelectedFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() && !selectedFile) {
            toast.error('Please enter a message or attach a file');
            return;
        }

        setLoading(true);
        try {
            let fileUrl = null;
            let fileName = null;

            if (selectedFile) {
                setUploading(true);
                try {
                    const uploadResult = await uploadFile(selectedFile);
                    if (uploadResult.success) {
                        fileUrl = uploadResult.fileUrl;
                        fileName = uploadResult.fileName;
                    }
                } catch (uploadError) {
                    toast.error('Failed to upload file');
                    return;
                } finally {
                    setUploading(false);
                }
            }

            if (selectedChat.type === 'department') {
                await sendChatMessage({
                    department: selectedChat.id,
                    message: newMessage.trim(),
                    fileUrl: fileUrl,
                    fileName: fileName
                });
            } else {
                await sendPrivateMessage({
                    receiverId: selectedChat.id,
                    message: newMessage.trim(),
                    fileUrl: fileUrl,
                    fileName: fileName
                });
            }

            setNewMessage('');
            setSelectedFile(null);
            fetchMessages();
            toast.success('Message sent!');

        } catch (error) {
            console.error('Error sending message:', error);
            toast.error('Failed to send message');
        } finally {
            setLoading(false);
        }
    };

    const parseMessage = (messageText) => {
        if (!messageText) return { text: '', file: null };
        const fileRegex = /\[FILE:([^:]+):([^\]]+)\]/;
        const match = messageText.match(fileRegex);
        if (match) {
            const [, fileUrl, fileName] = match;
            const text = messageText.replace(fileRegex, '').trim();
            return { text: text, file: { fileUrl, fileName } };
        }
        return { text: messageText, file: null };
    };

    const FileDisplay = ({ file }) => {
        if (!file) return null;
        const getFileIcon = (fileName) => {
            const ext = fileName.split('.').pop()?.toLowerCase();
            if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return '🖼️';
            if (ext === 'pdf') return '📄';
            return '📎';
        };

        return (
            <div className="file-attachment">
                <span className="file-icon">{getFileIcon(file.fileName)}</span>
                <span className="file-name">{file.fileName}</span>
            </div>
        );
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="chat-page">
            <div className="chat-layout">
                {/* Sidebar - All Chats */}
                <div className="chat-sidebar">
                    <div className="sidebar-header">
                        <h3>Team Chats</h3>
                        {hasNewMessages && (
                            <div className="chat-notification-badge">
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </div>
                        )}
                    </div>

                    <div className="chats-section">
                        <div className="section-title">Departments</div>
                        {departments.map(dept => (
                            <div
                                key={`dept-${dept}`}
                                className={`chat-item ${selectedChat.type === 'department' && selectedChat.id === dept ? 'active' : ''}`}
                                onClick={() => handleChatSelect({ type: 'department', id: dept, name: dept })}
                            >
                                <span className="chat-icon">#</span>
                                <span className="chat-name">{dept}</span>
                            </div>
                        ))}
                    </div>

                    <div className="chats-section">
                        <div className="section-title">Direct Messages</div>
                        {users.map(userItem => (
                            <div
                                key={`user-${userItem.id}`}
                                className={`chat-item ${selectedChat.type === 'private' && selectedChat.id === userItem.id ? 'active' : ''}`}
                                onClick={() => handleChatSelect({ type: 'private', id: userItem.id, name: userItem.name })}
                            >
                                <span className="chat-icon">👤</span>
                                <span className="chat-name">{userItem.name}</span>
                                <span className="user-role">{userItem.role}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Chat Area */}
                <div className="chat-main">
                    <div className="chat-header">
                        <h2>
                            {selectedChat.type === 'department' ? `# ${selectedChat.name}` : `💬 ${selectedChat.name}`}
                        </h2>
                        {hasNewMessages && (
                            <div className="new-messages-indicator">
                                New messages! Scroll to see them.
                            </div>
                        )}
                    </div>

                    <div className="messages-container" ref={messagesContainerRef}>
                        {messages.length === 0 ? (
                            <div className="no-messages">
                                <h3>No messages yet</h3>
                                <p>Start the conversation!</p>
                            </div>
                        ) : (
                            messages.map((message) => {
                                const { text, file } = parseMessage(message.message);
                                const isOwnMessage = message.user_id === user.id;
                                const userName = message.user_name || 'Unknown User';
                                const userInitial = userName.charAt(0).toUpperCase();

                                return (
                                    <div
                                        key={message.message_id || message.id}
                                        className={`message ${isOwnMessage ? 'own-message' : 'other-message'}`}
                                    >
                                        <div className="message-avatar">
                                            {userInitial}
                                        </div>
                                        <div className="message-content">
                                            <div className="message-header">
                                                <div className="message-sender-info">
                                                    <span className="message-sender">
                                                        {userName}
                                                    </span>
                                                    {message.user_role && (
                                                        <span className="message-role">{message.user_role}</span>
                                                    )}
                                                </div>
                                                <span className="message-time">
                                                    {formatTime(message.created_at)}
                                                </span>
                                            </div>
                                            {text && <div className="message-text">{text}</div>}
                                            {file && <FileDisplay file={file} />}
                                            {!text && file && <div className="file-only-indicator">Shared a file</div>}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <form onSubmit={sendMessage} className="chat-input">
                        {selectedFile && (
                            <div className="file-preview">
                                <span>📎 {selectedFile.name}</span>
                                <button type="button" onClick={removeSelectedFile}>×</button>
                            </div>
                        )}
                        <div className="input-container">
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileSelect}
                                style={{ display: 'none' }}
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="attach-btn"
                            >
                                📎
                            </button>
                            <input
                                type="text"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder="Type a message..."
                                className="message-input"
                            />
                            <button
                                type="submit"
                                disabled={!newMessage.trim() && !selectedFile}
                                className="send-btn"
                            >
                                Send
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
};

export default ChatPage;