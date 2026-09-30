import { CategoryTypes } from "../../../utils/enums/category.enums"

export type DeletionType = "hard" | "transfer"

export interface User {
    _id: string,
    title: string,
    firstName: string,
    lastName: string,
    position: string,
    email: string,
    phoneNo?: string | undefined,
    notifyVia: "whatsapp" | "sms",
    isActive: boolean,
    category: CategoryTypes,
    role: string,
    lastLoginAt: Date,
    orgId: string,
}

export type UserState = {
    users: User[],
    loading: boolean,
    error: string | null
    message: string | null;
}

export type CreateUserPayload = {
    orgId: string,
    title: string,
    firstName: string,
    lastName: string,
    postition?: string,
    phoneNo?: string | undefined,
    email: string,
    category: string
    role: "user"
}

export type UserType = 'internal' | 'external';

export type UpdateUserPayload = {
    id: string,
    title?: string,
    role?: string,
    firstName?: string,
    lastName?: string,
    email?: string,
    position?: string,
    phoneNo?: string | undefined,
    category: string,
    orgId?: string
}


