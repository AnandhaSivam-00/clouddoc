type DashboardData = {
    stats: {
        totalFiles: number;
        totalFolders: number;
        sharedFromYou: number;
        sharedToYou: number;
    };
    sharedFiles: File[];
}

type File = {
    fileName: string;
    fileId: string;
    sharedWith: string;
    userId: string;
    expiresAt: Date;
    status: "Active" | "Inactive";
    fileType: string;
}

export interface UserDashboardState {
    data: DashboardData;
    sharedFilesLoading: boolean;
    loading: boolean;
    error: string | null;
}

export type { DashboardData, File };
