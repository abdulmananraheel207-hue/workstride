
import HierarchyCreator from "./newHierarchy";

const MemberForm = ({ onSuccess, onCancel }) => {
    return (
        <HierarchyCreator onSuccess={onSuccess} onCancel={onCancel} />
    );

}
export default MemberForm;
/*const MemberForm = ({ onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        department: "",
        role: "",
        email: "",
        password: "",
        parentId: "",
    });
    const [members, setMembers] = useState([]);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchMembers = async () => {
            try {
                const res = await getHierarchy();
                setMembers(res.data.members || []);
            } catch (err) {
                console.error("Error fetching members:", err);
            }
        };
        fetchMembers();
    }, []);

    const validate = () => {
        let errs = {};

        if (!formData.department.trim()) {
            errs.department = "Department is required";
        }

        if (!formData.role.trim()) {
            errs.role = "Role is required";
        }

        if (!formData.email.trim()) {
            errs.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            errs.email = "Invalid email format";
        }

        if (!formData.password || formData.password.length < 6) {
            errs.password = "Password must be at least 6 characters";
        }

        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));

        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validate()) {
            return;
        }

        setLoading(true);

        try {
            const dataToSend = {
                ...formData,
                parentId: formData.parentId || null
            };

            await addMember(dataToSend);
            toast.success("Team member added successfully!");
            onSuccess();
        } catch (err) {
            const errorMessage = err.response?.data?.error || "Error adding member";
            toast.error(errorMessage);
            setErrors({ general: errorMessage });
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="member-form">
            {errors.general && (
                <div className="error-message">
                    {errors.general}
                </div>
            )}

            <div className="form-group">
                <label className="form-label">Department</label>
                <input
                    type="text"
                    name="department"
                    placeholder="e.g., Engineering, Marketing, Sales"
                    value={formData.department}
                    onChange={handleChange}
                    className={`form-input ${errors.department ? "error" : ""}`}
                />
                {errors.department && (
                    <div className="error-message">{errors.department}</div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Role/Position</label>
                <input
                    type="text"
                    name="role"
                    placeholder="e.g., Senior Developer, Project Manager"
                    value={formData.role}
                    onChange={handleChange}
                    className={`form-input ${errors.role ? "error" : ""}`}
                />
                {errors.role && (
                    <div className="error-message">{errors.role}</div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                    type="email"
                    name="email"
                    placeholder="Enter email address"
                    value={formData.email}
                    onChange={handleChange}
                    className={`form-input ${errors.email ? "error" : ""}`}
                />
                {errors.email && (
                    <div className="error-message">{errors.email}</div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Password</label>
                <input
                    type="password"
                    name="password"
                    placeholder="Create a password (min 6 characters)"
                    value={formData.password}
                    onChange={handleChange}
                    className={`form-input ${errors.password ? "error" : ""}`}
                />
                {errors.password && (
                    <div className="error-message">{errors.password}</div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Reports To (Optional)</label>
                <select
                    name="parentId"
                    value={formData.parentId}
                    onChange={handleChange}
                    className="form-select"
                >
                    <option value="">No direct manager</option>
                    {members.map((member) => (
                        <option key={member.user_id} value={member.user_id}>
                            {member.user_email} - {member.user_role}
                        </option>
                    ))}
                </select>
            </div>

            <div className="form-actions">
                <button
                    type="button"
                    onClick={onCancel}
                    className="cancel-btn"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={loading}
                    className="submit-btn"
                >
                    {loading ? "Adding..." : "Add Member"}
                </button>
            </div>
        </form>
    );
};

export default MemberForm;*/
