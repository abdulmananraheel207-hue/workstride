import React, { useState } from "react";
import HierarchyTree from "../components/Hierarchy/HierarchyTree";
import { useAuth } from "../context/AuthContext";
import '../styles/Hierarchypage.css';


function HierarchyPage() {
    const [refreshHierarchy] = useState(0);
    const [editMode, setEditMode] = useState(false);
    const { user } = useAuth();

    return (
        <div className="hierarchy-page">
            <div className="hierarchy-header">
                <div>
                    <h1>Team Hierarchy</h1>
                    <p>View your organizational structure</p>
                </div>
                {user?.role?.toLowerCase() === 'ceo' && (
                    <button
                        className={`add-member-btn ${editMode ? 'active' : ''}`}
                        onClick={() => setEditMode(prev => !prev)}
                    >
                        {editMode ? 'Done Editing' : 'Edit Team'}
                    </button>
                )}
            </div>

            <div className="hierarchy-content">
                <HierarchyTree refresh={refreshHierarchy} enableEditing={editMode} />
            </div>
        </div>
    );
}

export default HierarchyPage;