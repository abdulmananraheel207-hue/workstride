export const getStatusColor = (status) => {
    switch (status) {
        case 'completed': return 'bg-green-500';
        case 'in-progress': return 'bg-blue-500';
        case 'pending': return 'bg-yellow-500';
        case 'on_hold': return 'bg-red-500';
        default: return 'bg-gray-500';
    }
};

export const getPriorityColor = (priority) => {
    switch (priority) {
        case 'urgent': return 'bg-red-500';
        case 'high': return 'bg-yellow-500';
        case 'medium': return 'bg-blue-500';
        case 'low': return 'bg-green-500';
        default: return 'bg-gray-500';
    }
};

export const extractNameFromEmail = (email) => {
    if (!email) return 'N/A';

    const name = email
        .split('@')[0]       // Get part before @
        .replace(/\./g, ' ') // Replace dots with spaces
        .replace(/\d/g, ''); // Remove numbers

    // Convert the entire string to uppercase
    return name.toUpperCase();
};

export const formatDateTime = (dateString, timeString) => {
    // Handle the date part
    const d = dateString ? new Date(dateString) : null;
    const formattedDate = d ? d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }) : 'N/A';

    // Handle the time part (convert to 12-hour clock)
    if (!timeString) return `${formattedDate} - N/A`;

    const [hours, minutes] = timeString.split(':');
    const h = parseInt(hours, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const formattedHours = h % 12 || 12;
    const formattedTime = `${formattedHours}:${minutes} ${ampm}`;

    return `${formattedDate} - ${formattedTime}`;
};

// Format date for notifications
export const formatDate = (dateString) => {
    if (!dateString) return '';

    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now - date;
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    // Just now (less than 1 minute)
    if (diffInMinutes < 1) {
        return 'Just now';
    }

    // Minutes ago (less than 60 minutes)
    if (diffInMinutes < 60) {
        return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
    }

    // Hours ago (less than 24 hours)
    if (diffInHours < 24) {
        return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
    }

    // Days ago (less than 7 days)
    if (diffInDays < 7) {
        return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
    }

    // Format as date for older notifications
    const options = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };

    return date.toLocaleDateString('en-US', options);
};