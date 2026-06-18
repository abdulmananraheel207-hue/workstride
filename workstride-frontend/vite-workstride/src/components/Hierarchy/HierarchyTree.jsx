import React, { useEffect, useState } from "react";
import { getHierarchyTree, deleteMember, addMember, updateMember } from "../../api/hierarchyApi";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

const MemberNode = ({ member, onDelete, onAdd, onEdit, level = 0, canEdit }) => {
    const [isExpanded, setIsExpanded] = useState(true);

    const handleDelete = async () => {
        if (!window.confirm(`Are you sure you want to remove ${member.user_email} from the team?`)) {
            return;
        }

        {
            await deleteMember(member.user_id);
            onDelete(member.user_id);
            toast.success("Team member removed successfully!");
        }
    };

    const handleEdit = () => {
        onEdit(member);
    };

    return (
        <div className="member-node" style={{ marginLeft: `${level * 20}px` }}>
            <div className="member-card">
                <div className="member-info">
                    <div className="member-avatar">
                        {member.user_email.charAt(0).toUpperCase()}
                    </div>
                    <div className="member-details">
                        <h4 className="member-name">{member.user_email}</h4>
                        <p className="member-role">{member.user_role}</p>
                        {member.department && (
                            <p className="member-department">{member.department}</p>
                        )}
                    </div>
                </div>

                <div className="member-actions">
                    {member.children && member.children.length > 0 && (
                        <button
                            className="expand-btn"
                            title="Click to see other members"
                            onClick={() => setIsExpanded(!isExpanded)}
                        >
                            {isExpanded ? '−' : '+'}
                        </button>
                    )}
                    {canEdit && (
                        <>
                            {/* EDIT BUTTON */}
                            <button
                                className="w-8 h-8 rounded-full bg-blue-600 text-white border-none flex items-center justify-center font-bold cursor-pointer transition-all duration-200 hover:bg-blue-700"
                                title="Edit Member"
                                onClick={handleEdit}
                            >
                                ✏️
                            </button>
                            {/* ADD BUTTON */}
                            <button
                                className="w-8 h-8 rounded-full bg-green-600 text-white border-none flex items-center justify-center font-bold cursor-pointer transition-all duration-200 hover:bg-green-700"
                                title="Add Member"
                                onClick={() => onAdd(member)}
                            >
                                +
                            </button>
                            {/* DELETE BUTTON */}
                            <button
                                className="w-8 h-8 rounded-full bg-red-600 text-white border-none flex items-center justify-center font-bold cursor-pointer transition-all duration-200 hover:bg-red-700"
                                title="Remove Member"
                                onClick={handleDelete}
                            >
                                🗑️
                            </button>
                        </>
                    )}
                </div>
            </div>

            {isExpanded && member.children && member.children.length > 0 && (
                <div className="member-children">
                    {member.children.map((child) => (
                        <MemberNode
                            key={child.user_id}
                            member={child}
                            onDelete={onDelete}
                            onAdd={onAdd}
                            onEdit={onEdit}
                            level={level + 1}
                            canEdit={canEdit}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const HierarchyTree = ({ refresh, enableEditing = false }) => {
    const [tree, setTree] = useState(null);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const canEdit = !!(user && user.role && user.role.toLowerCase() === 'ceo' && enableEditing);
    const [showForm, setShowForm] = useState(false);
    const [formParent, setFormParent] = useState(null);
    const [editingMember, setEditingMember] = useState(null);
    const [formData, setFormData] = useState({
        department: '',
        role: '',
        email: '',
        password: ''
    });

    useEffect(() => {
        fetchTree();
    }, [refresh]);

    const fetchTree = async () => {
        try {
            setLoading(true);
            const res = await getHierarchyTree();
            setTree(res.data);
        } catch (err) {
            console.error("Error fetching hierarchy tree:", err);
            toast.error("Failed to load team hierarchy");
        } finally {
            setLoading(false);
        }
    };

    const openAddForm = (parentMember) => {
        setFormParent(parentMember);
        setEditingMember(null);
        setFormData({ department: '', role: '', email: '', password: '' });
        setShowForm(true);
    };

    const openEditForm = (member) => {
        setEditingMember(member);
        setFormParent(null);
        setFormData({
            department: member.department || '',
            role: member.user_role || '',
            email: member.user_email || '',
            password: '' // Password field is empty by default for editing
        });
        setShowForm(true);
    };

    const submitForm = async (e) => {
        e.preventDefault();
        try {
            if (editingMember) {
                // UPDATE existing member - using the correct field names for your API
                const payload = {
                    name: formData.email.split('@')[0], // Extract name from email
                    role: formData.role,
                    department: formData.department,
                    reports_to: formParent?.user_id || (formParent === 'ceo' ? null : null),
                    ...(formData.password && { password: formData.password }) // Only include password if provided
                };

                console.log('Updating member with payload:', payload);
                await updateMember(editingMember.user_id, payload);
                toast.success('Member updated successfully!');
            } else {
                // ADD new member
                const payload = {
                    name: formData.email.split('@')[0],
                    department: formData.department,
                    role: formData.role,
                    email: formData.email,
                    password: formData.password,
                    parentId: formParent?.user_id || (formParent === 'ceo' ? null : null)
                };

                console.log('Adding member with payload:', payload);
                await addMember(payload);
                toast.success('Member added successfully!');
            }

            setShowForm(false);
            fetchTree();
        } catch (err) {
            console.error('Form submission error:', err);
            console.error('Error response:', err.response?.data);
            const msg = err.response?.data?.error || (editingMember ? 'Failed to update member' : 'Failed to add member');
            toast.error(msg);
        }
    };

    const handleMemberDelete = (deletedUserId) => {
        const removeFromTree = (nodes) => {
            return nodes.filter(node => {
                if (node.user_id === deletedUserId) {
                    return false;
                }
                if (node.children) {
                    node.children = removeFromTree(node.children);
                }
                return true;
            });
        };

        setTree(prevTree => removeFromTree(prevTree));
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading team hierarchy...</p>
            </div>
        );
    }

    if (!tree || tree.length === 0) {
        return (
            <div className="no-hierarchy">
                <div className="no-hierarchy-icon">👥</div>
                <h3>No team members yet</h3>
                <p>Add your first team member to get started!</p>
            </div>
        );
    }

    return (
        <>
            <div className="hierarchy-tree">
                <div className="tree-container">
                    {tree.map((member) => (
                        <MemberNode
                            key={member.user_id}
                            member={member}
                            onDelete={handleMemberDelete}
                            onAdd={openAddForm}
                            onEdit={openEditForm}
                            canEdit={canEdit}
                        />
                    ))}
                </div>
            </div>

            {canEdit && showForm && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>{editingMember ? 'Edit Team Member' : 'Add Team Member'}</h2>
                            <button className="close-btn" onClick={() => setShowForm(false)}>×</button>
                        </div>
                        <form className="member-form" onSubmit={submitForm}>
                            <div className="form-group">
                                <label className="form-label">Department</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={formData.department}
                                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Role</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Email</label>
                                <input
                                    className="form-input"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    required
                                    disabled={!!editingMember}
                                />
                                {editingMember && (
                                    <small className="form-help">Email cannot be changed</small>
                                )}
                            </div>
                            <div className="form-group">
                                <label className="form-label">
                                    Password
                                </label>
                                <input
                                    className="form-input"
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    required={!editingMember} // Required only for new members
                                    placeholder={editingMember ? "Enter new password (leave blank to keep current)" : "Enter password"}
                                />
                                {editingMember && (
                                    <small className="form-help">
                                        Leave blank to keep the current password
                                    </small>
                                )}
                            </div>
                            <div className="form-actions">
                                <button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>Cancel</button>
                                <button type="submit" className="submit-btn">
                                    {editingMember ? 'Update Member' : 'Add Member'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default HierarchyTree;