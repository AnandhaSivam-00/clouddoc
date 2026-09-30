export interface Pagination {
    currentPage: number,
    totalPages: number,
    totalCount: number,
    limit: number,
    hasNextPage: boolean,
    hasPrevPage: boolean,
}

export type BasicErrorType = {
    title: string,
    status: number,
    details?: string,
    instance?: string,
    message?: string
}

export interface BasicResponseType {
    success: boolean,
    message: string,
    error: null | BasicErrorType
}