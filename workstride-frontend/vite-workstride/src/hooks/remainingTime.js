import { useState, useEffect } from 'react';

// Helper function to format milliseconds into D:H:M:S string, handling negative differences
const formatTimeDifference = (milliseconds) => {
    // Determine if the time is overdue (negative)
    const isOverdue = milliseconds < 0;
    const absoluteMilliseconds = Math.abs(milliseconds);

    const totalSeconds = Math.floor(absoluteMilliseconds / 1000);

    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const pad = (num) => String(num).padStart(2, '0');

    // Build the time string
    let timeString = '';

    // Only show days/hours/minutes if they are present or we are formatting overdue time
    if (days > 0) {
        timeString += `${days}d `;
    }
    timeString += `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;

    return isOverdue ? `OVERDUE by: ${timeString}` : timeString;
};

const useCountdownTimer = (endDateString, endTimeString) => {
    // 1. Combine Date and Time into a single JavaScript Date object
    const endDateTimeString = `${endDateString}T${endTimeString}`;
    const targetTime = new Date(endDateTimeString).getTime();

    // 2. State to hold the formatted time string
    const [displayTime, setDisplayTime] = useState('');

    // 3. State to check if the task has already expired (time difference is <= 0)
    const [isExpired, setIsExpired] = useState(false);

    useEffect(() => {
        if (!endDateString || !endTimeString) {
            setDisplayTime('N/A');
            return;
        }

        const intervalId = setInterval(() => {
            const now = new Date().getTime();
            const timeDifference = targetTime - now; // This will be negative if overdue

            if (timeDifference <= 0) {
                // Time's up or overdue
                setIsExpired(true);
            } else {
                // Still counting down
                setIsExpired(false);
            }

            // Format the time difference (positive or negative) for display
            setDisplayTime(formatTimeDifference(timeDifference));
        }, 1000);

        // Cleanup function
        return () => clearInterval(intervalId);
    }, [endDateString, endTimeString, targetTime]);

    return { displayTime, isExpired };
};

export default useCountdownTimer;