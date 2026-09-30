export type PolicyState = {
    data: {
        stats: SharedPolicyFileStats,
        fileDetails: {
            data: SharedPolicyDetails[]
            pagination: {
                page: number,
                limit: number,
                totalRecords: number,
                totalPages: number
            }
        }
    }
    statsLoading: boolean,
    deleteLoading: boolean,
    detailsLoading: boolean,
    error: string | null
}
export interface SharedPolicyDetails {
    _id: string,
    email: string,
    status: "shared" | "agreed" | "disagree",
    orgId: string,
    sharedBy: string,
    fileId: string,
    fileType: string,
    fileName: string,
    expiresAt: Date,
    token: string,
    createdBy: string,
    updatedBy: string
}

export type SharedPolicyFileStats = {
    data: {
        _id: string,
        totalCount: number,
        fileType:string
        fileName: string,
        sharedCount: number,
        agreedCount: number,
        disagreedCount: number
    }[],
    pagination: {
        page: number,
        limit: number,
        totalRecords: number,
        totalPages: number
    }
}


export type SharePolicyFileToUsers_ReqPayload = {
    emails: string[],
    fileName: string,
    fileType: string,
    expiresAt: string | undefined,
    orgId:string
}