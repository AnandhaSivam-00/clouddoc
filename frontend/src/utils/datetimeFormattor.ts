import {
    format,
    differenceInMinutes,
    differenceInHours,
    differenceInDays,
} from 'date-fns';

// Format timestamp to relative time (e.g, '5 minutes ago')
export const formatTimestamp = (timestamp: Date | string) => {
    const now = new Date();
    const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;

    // if (isNaN(timestamp.getTime())) {
    //     return 'Invalid date';
    // }

    const minutes = differenceInMinutes(now, date);
    const hours = differenceInHours(now, date);
    const days = differenceInDays(now, date);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days} days ago`;
};

// Format date to 'DD-MM-YYYY hh:mm AM/PM'
export const formatDateTime = (timestamp: Date) => {
    return format(timestamp, 'dd-MM-yyyy hh:mm a').toUpperCase();
}

// Format date to MMM d, yyyy (e.g., Oct 24, 2023)
export const formatDate = (timestamp: Date) => {
    if(!timestamp) return '';
    return format(timestamp, 'MMM d, yyyy');
};

// Format time to HH:MM AM/PM (e.g., 10:30 AM)
export const formatTime = (timestamp: Date) => {
    if(!timestamp) return '';
    return format(timestamp, 'hh:mm a').toUpperCase();
};

// Format date for datetime-local input (YYYY-MM-DDTHH:MM)
export const formatForDatetimeLocal = (date: Date | string | null | undefined): string => {
    if(!date) return '';

    if(typeof date === 'string') {
        date = new Date(date);
    }

    if(isNaN(date.getTime())) {
        return '';
    }

    return format(date, "yyyy-MM-dd'T'HH:mm");
};

// Convert datetime-local string to ISO string for backend
export const convertDatetimeLocalToISO = (datetimeLocal: string): string => {
    if(!datetimeLocal) return '';
    return new Date(datetimeLocal).toISOString();
};

export const getTimeRemaining = (expiryDate: Date | string) => {
    const now = new Date();
    const expiry = new Date(expiryDate);
    const totalMinutes = differenceInMinutes(expiry, now);
    
    if (totalMinutes <= 0) return "Expired";
    
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    if (hours > 0) {
        return `${hours} hours ${minutes} mins left`;
    }
    return `${minutes} mins left`;
};

