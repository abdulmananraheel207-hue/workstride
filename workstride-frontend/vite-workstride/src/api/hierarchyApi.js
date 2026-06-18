import axiosInstance from "./axiosInstance";

// Get flat hierarchy (all company users)
export const getHierarchy = async () => {
    {
        const response = await axiosInstance.get("/hierarchy");
        return response;
    }
};


// Get hierarchy as tree structure
export const getHierarchyTree = async () => {
    {
        const response = await axiosInstance.get("/hierarchy/tree");
        return response;
    }
};

// Add new team member (CEO only)
export const addMember = async (data) => {
    {
        const memberData = {
            department: data.department,
            role: data.role,
            email: data.email,
            password: data.password,
            reportsTo: data.parentId || null,
            name: data.name || data.email.split('@')[0]
        };

        const response = await axiosInstance.post("/hierarchy/add-member", memberData);
        return response;
    }
};

// Update team member (CEO only)
export const updateMember = async (userId, data) => {
    const updateData = {
        name: data.name,
        role: data.role || data.user_role,
        department: data.department,
        reports_to: data.reports_to || data.parentId
    };

    // Include password if provided
    if (data.password) {
        updateData.password = data.password;
    }

    console.log('📤 Sending update data:', updateData);
    const response = await axiosInstance.put(`/hierarchy/update-member/${userId}`, updateData);
    return response;
};

// Delete team member (CEO only)
export const deleteMember = async (userId) => {
    {
        const response = await axiosInstance.delete(`/hierarchy/delete-member/${userId}`);
        return response;
    }
};

// Get available roles
export const getRoles = async () => {
    {
        const response = await axiosInstance.get("/hierarchy/roles");
        return response;
    }
};

// Create bulk hierarchy (CEO only)
export const createHierarchy = async (hierarchyData) => {
    {
        const response = await axiosInstance.post("/hierarchy/create", {
            hierarchy: hierarchyData
        });
        return response;
    }
};

// Helper function to format member data
export const formatMemberData = (member) => {
    return {
        user_id: member.user_id,
        name: member.name,
        user_email: member.user_email,
        user_role: member.user_role,
        department: member.department,
        reports_to: member.reports_to,
        children: member.children || []
    };
};