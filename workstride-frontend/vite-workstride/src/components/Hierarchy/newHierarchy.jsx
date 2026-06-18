import React, { useState } from 'react';
import { Plus, Save, User, Mail, Lock, Building, Trash2 } from 'lucide-react';

const HierarchyCreator = ({ onSave, onCancel, ceoEmail }) => {
    const [hierarchy, setHierarchy] = useState({
        ceo: {
            id: 'ceo',
            name: 'CEO',
            email: ceoEmail,
            department: 'Executive',
            role: 'CEO',
            children: []
        }
    });

    const [showMemberForm, setShowMemberForm] = useState(false);
    const [selectedParent, setSelectedParent] = useState(null);
    const [currentLevel, setCurrentLevel] = useState('');
    const [memberForm, setMemberForm] = useState({
        department: '',
        role: '',
        email: '',
        password: ''
    });
    const [errors, setErrors] = useState({});

    const levels = {
        cLevel: { name: 'C-Level', placeholder: 'Assign CTO/CFO/CMO etc.', color: 'bg-purple-100 border-purple-300' },
        manager: { name: 'Manager', placeholder: 'Assign Manager/Deputy Manager etc.', color: 'bg-green-100 border-green-300' },
        employee: { name: 'Employee', placeholder: 'Assign Employee/Associate etc.', color: 'bg-blue-100 border-blue-300' }
    };

    const addPosition = (parentId, level) => {
        setSelectedParent(parentId);
        setCurrentLevel(level);
        setShowMemberForm(true);
        setMemberForm({ department: '', role: '', email: '', password: '' });
        setErrors({});
    };

    const handleMemberFormChange = (e) => {
        const { name, value } = e.target;
        setMemberForm(prev => ({
            ...prev,
            [name]: value
        }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validateMemberForm = () => {
        const newErrors = {};
        if (!memberForm.department.trim()) newErrors.department = 'Department is required';
        if (!memberForm.role.trim()) newErrors.role = 'Role is required';
        if (!memberForm.email.trim()) newErrors.email = 'Email is required';
        else if (!/\S+@\S+\.\S+/.test(memberForm.email)) newErrors.email = 'Invalid email';
        if (!memberForm.password) newErrors.password = 'Password is required';
        else if (memberForm.password.length < 6) newErrors.password = 'Password must be at least 6 characters';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const saveMember = () => {
        if (!validateMemberForm()) return;

        const newMember = {
            id: `${selectedParent}_${Date.now()}`,
            ...memberForm,
            level: currentLevel,
            parentId: selectedParent,
            children: []
        };

        setHierarchy(prev => {
            const updated = { ...prev };
            if (selectedParent === 'ceo') {
                updated.ceo.children.push(newMember);
            } else {
                const addToParent = (node) => {
                    if (node.id === selectedParent) {
                        node.children.push(newMember);
                        return true;
                    }
                    for (let child of node.children) {
                        if (addToParent(child)) return true;
                    }
                    return false;
                };
                addToParent(updated.ceo);
            }
            return updated;
        });

        setShowMemberForm(false);
    };

    const removeMember = (memberId) => {
        setHierarchy(prev => {
            const updated = { ...prev };
            const removeFromParent = (node) => {
                node.children = node.children.filter(child => {
                    if (child.id === memberId) return false;
                    removeFromParent(child);
                    return true;
                });
            };
            removeFromParent(updated.ceo);
            return updated;
        });
    };

    const renderNode = (node, level = 0) => {
        const levelConfig = levels[node.level] || { color: 'bg-gray-100 border-gray-300' };

        return (
            <div key={node.id} className="flex flex-col items-center">
                <div className={`relative p-4 rounded-lg border-2 ${levelConfig.color} min-w-48 text-center`}>
                    <div className="font-semibold text-gray-800">{node.role}</div>
                    <div className="text-sm text-gray-600">{node.department}</div>
                    <div className="text-xs text-gray-500 mt-1">{node.email}</div>

                    {node.id !== 'ceo' && (
                        <button
                            onClick={() => removeMember(node.id)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        >
                            <Trash2 size={12} />
                        </button>
                    )}
                </div>

                {/* Add buttons for different levels */}
                {(node.id === 'ceo' || node.level === 'cLevel') && (
                    <div className="flex mt-4 space-x-2">
                        {node.id === 'ceo' && (
                            <button
                                onClick={() => addPosition('ceo', 'cLevel')}
                                className="bg-purple-500 text-white rounded-full p-2 hover:bg-purple-600"
                                title="Add C-Level Position"
                            >
                                <Plus size={16} />
                            </button>
                        )}
                        {(node.id === 'ceo' || node.level === 'cLevel') && (
                            <button
                                onClick={() => addPosition(node.id, 'manager')}
                                className="bg-green-500 text-white rounded-full p-2 hover:bg-green-600"
                                title="Add Manager"
                            >
                                <Plus size={16} />
                            </button>
                        )}
                    </div>
                )}

                {node.level === 'manager' && (
                    <div className="flex mt-4">
                        <button
                            onClick={() => addPosition(node.id, 'employee')}
                            className="bg-blue-500 text-white rounded-full p-2 hover:bg-blue-600"
                            title="Add Employee"
                        >
                            <Plus size={16} />
                        </button>
                    </div>
                )}

                {/* Render children */}
                {node.children && node.children.length > 0 && (
                    <div className="mt-8">
                        {/* Connection line */}
                        <div className="w-px h-8 bg-gray-400 mx-auto mb-4"></div>

                        <div className="flex flex-wrap justify-center gap-8">
                            {node.children.map(child => (
                                <div key={child.id} className="relative">
                                    {/* Connection lines */}
                                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 w-px h-4 bg-gray-400"></div>
                                    {renderNode(child, level + 1)}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const handleSave = async () => {
        const hierarchyData = [];

        const extractNodes = (node, parentId = null) => {
            if (node.id !== 'ceo') {
                hierarchyData.push({
                    department: node.department,
                    role: node.role,
                    email: node.email,
                    password: node.password,
                    parentId: parentId,
                    level: node.level
                });
            }

            node.children.forEach(child => {
                extractNodes(child, node.id === 'ceo' ? null : node.id);
            });
        };

        extractNodes(hierarchy.ceo);

        try {
            const response = await fetch('/api/hierarchy/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ hierarchy: hierarchyData })
            });

            if (response.ok) {
                alert('Hierarchy created successfully!');
                onSave();
            } else {
                const error = await response.json();
                alert('Error creating hierarchy: ' + error.error);
            }
        } catch (error) {
            alert('Network error: ' + error.message);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4">
            <div className="max-w-6xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">Organization Hierarchy</h1>
                    <p className="text-gray-600">Build your company's organizational structure</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
                    <div className="overflow-x-auto">
                        {renderNode(hierarchy.ceo)}
                    </div>
                </div>

                <div className="flex justify-between">
                    <button
                        onClick={handleSave}
                        className="flex items-center space-x-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 font-medium"
                    >
                        <Save size={20} />
                        <span>Save Hierarchy</span>
                    </button>

                    <button
                        onClick={onCancel}
                        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                    >
                        Cancel
                    </button>
                </div>
            </div>

            {/* Member Form Modal */}
            {showMemberForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-xl font-bold text-gray-800 mb-4">
                            Add {levels[currentLevel]?.name} Position
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                                <div className="relative">
                                    <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        name="department"
                                        value={memberForm.department}
                                        onChange={handleMemberFormChange}
                                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${errors.department ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        placeholder="e.g., Technology, Marketing"
                                    />
                                </div>
                                {errors.department && <p className="text-red-500 text-sm mt-1">{errors.department}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        name="role"
                                        value={memberForm.role}
                                        onChange={handleMemberFormChange}
                                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${errors.role ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        placeholder={levels[currentLevel]?.placeholder}
                                    />
                                </div>
                                {errors.role && <p className="text-red-500 text-sm mt-1">{errors.role}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="email"
                                        name="email"
                                        value={memberForm.email}
                                        onChange={handleMemberFormChange}
                                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${errors.email ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        placeholder="Enter email address"
                                    />
                                </div>
                                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="password"
                                        name="password"
                                        value={memberForm.password}
                                        onChange={handleMemberFormChange}
                                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${errors.password ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        placeholder="Enter password"
                                    />
                                </div>
                                {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                            </div>
                        </div>

                        <div className="flex space-x-3 mt-6">
                            <button
                                onClick={saveMember}
                                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 font-medium"
                            >
                                Add Member
                            </button>
                            <button
                                onClick={() => setShowMemberForm(false)}
                                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 font-medium"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HierarchyCreator;