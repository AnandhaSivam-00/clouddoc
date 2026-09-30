export const captializeFirstLetter = (text: string | undefined): string => {
    if(!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1);
}

export const allUnderscoreToSpace = (text: string): string => {
    if(!text) return '';
    return text.replace(/_/g, ' ');
}

export const getInitials = (name: string) => {
    if (!name) return '??';
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
};

export const formatUserNameToYou = (fromName: string | undefined, currentUserName: string | undefined): string => {
    if(!fromName || !currentUserName) return '';
    
    if(fromName.trim() === currentUserName.trim()) {
        return 'You';
    }
    return fromName;
}