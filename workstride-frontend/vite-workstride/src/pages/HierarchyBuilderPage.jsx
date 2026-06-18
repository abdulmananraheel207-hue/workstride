import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createHierarchy } from '../api/hierarchyApi';
import '../styles/Hierarchypage.css';

const HierarchyBuilderPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [nodes, setNodes] = useState([
    { id: 'ceo', title: 'CEO', level: 0, children: [] }
  ]);
  const [currentForm, setCurrentForm] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Restrict access to CEO only
  useEffect(() => {
    if (!user) return;
    if (!user.role || user.role.toLowerCase() !== 'ceo') {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Add a new node to the hierarchy
  const addNode = (parentId, level) => {
    setCurrentForm({
      parentId,
      level,
      department: '',
      role: '',
      email: '',
      password: ''
    });
  };

  // Handle form submission for a new node
  const handleFormSubmit = (e) => {
    e.preventDefault();

    // Create a new node with the form data
    const newNode = {
      id: Date.now().toString(),
      title: currentForm.role,
      level: currentForm.level,
      department: currentForm.department,
      role: currentForm.role,
      email: currentForm.email,
      password: currentForm.password,
      parentId: currentForm.parentId,
      children: []
    };

    // Update the nodes state with the new node
    setNodes(prevNodes => {
      const updatedNodes = [...prevNodes];

      // Find the parent node and add the new node to its children
      const addChildToParent = (nodes, parentId) => {
        return nodes.map(node => {
          if (node.id === parentId) {
            return {
              ...node,
              children: [...node.children, newNode]
            };
          } else if (node.children.length > 0) {
            return {
              ...node,
              children: addChildToParent(node.children, parentId)
            };
          }
          return node;
        });
      };

      return addChildToParent(updatedNodes, currentForm.parentId);
    });

    // Reset the form
    setCurrentForm(null);
  };

  // Convert the hierarchical structure to a flat array for API submission
  const flattenHierarchy = (nodes, parentId = null) => {
    let result = [];

    nodes.forEach(node => {
      if (node.id !== 'ceo') {
        result.push({
          department: node.department,
          role: node.title,
          email: node.email,
          password: node.password,
          parentId: parentId || 'ceo',
          level: node.level
        });
      }

      if (node.children && node.children.length > 0) {
        result = [...result, ...flattenHierarchy(node.children, node.id)];
      }
    });

    return result;
  };

  // Save the entire hierarchy
  const saveHierarchy = async () => {
    try {
      setIsSubmitting(true);
      const hierarchyData = flattenHierarchy(nodes);
      // createHierarchy already wraps payload; pass the array directly
      await createHierarchy(hierarchyData);
      navigate('/dashboard');
    } catch (error) {
      console.error('Error saving hierarchy:', error);
      alert('Failed to save hierarchy. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render a node and its children recursively
  const renderNode = (node, isRoot = false) => {
    return (
      <div key={node.id} className={`hierarchy-node ${isRoot ? 'root-node' : ''}`}>
        <div className="node-content">
          {isRoot ? (
            <div className="node-title">{node.title}</div>
          ) : (
            <div className="node-title">{node.title}</div>
          )}

          {node.level < 2 && (
            <button
              className="add-node-btn"
              onClick={() => addNode(node.id, node.level + 1)}
            >
              +
            </button>
          )}
        </div>

        {node.children.length > 0 && (
          <div className="node-children">
            {node.children.map(child => renderNode(child))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="hierarchy-builder-page">
      <h1>Organization Hierarchy</h1>
      <p className="hierarchy-instructions">
        Build your company's organizational structure by adding positions below.
      </p>

      <div className="hierarchy-tree">
        {nodes.map(node => renderNode(node, true))}
      </div>

      {currentForm && (
        <div className="node-form-overlay">
          <div className="node-form-container">
            <h3>{currentForm.parentId === 'ceo' ? 'Add Executive' : 'Add Team Member'}</h3>
            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label>Department</label>
                <input
                  type="text"
                  value={currentForm.department}
                  onChange={(e) => setCurrentForm({ ...currentForm, department: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Role</label>
                <input
                  type="text"
                  placeholder={currentForm.parentId === 'ceo' ? "CTO, CFO, etc." : "Manager, Team Lead, etc."}
                  value={currentForm.role}
                  onChange={(e) => setCurrentForm({ ...currentForm, role: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={currentForm.email}
                  onChange={(e) => setCurrentForm({ ...currentForm, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={currentForm.password}
                  onChange={(e) => setCurrentForm({ ...currentForm, password: e.target.value })}
                  required
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="submit-btn">Add</button>
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setCurrentForm(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="hierarchy-actions">
        <button
          className="save-hierarchy-btn"
          onClick={saveHierarchy}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : 'Save Hierarchy'}
        </button>
      </div>
    </div>
  );
};

export default HierarchyBuilderPage;