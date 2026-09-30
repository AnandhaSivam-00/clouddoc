export interface Admin {
    _id: string,
    title: string,
    firstName: string,
    lastName: string,
    position: string,
    category: string,
    email: string,
    phoneNo: string,
    role: string,
    orgId: string,
    isActive: boolean,
}
export interface AdminState {
    admins: Admin[];
    pagination: {
        currentPage: number,
        totalPages: number,
        totalCount: number,
        limit: number,
        hasNextPage: boolean
    }
    loading: boolean;
    error: string | null;
}

export type createAdminPayload = {
    title: string,
    firstName: string,
    lastName: string,
    email: string,
    position: string,
    phoneNo?: string,
    orgId: string,
    category: string,
}
export type EditAdminPayload = {
    id: string,
    title?: string,
    orgId?:string,
    firstName?: string,
    lastName?: string,
    email?: string,
    position?: string,
    phoneNo?: string,
    category?: string,
    role?: string
} 