import { createAsyncThunk } from "@reduxjs/toolkit";
import { SharedFileType } from "./file.shareTypes";
import { api } from "../../../services/api";
import { User } from "../../auth/authTypes";
import { BasicResponseType } from "../../types";



type PaginationType = {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

type GetUsersResponse = BasicResponseType & {
    data: {
        users: User[];
        pagination: PaginationType;
    }
}

type GetUsersArgs = { 
    orgId?: string | null | undefined;
    category: string;
    search?: string;
}

export const getUsersBasedOnCategory = createAsyncThunk<GetUsersResponse, GetUsersArgs, { rejectValue: string }>(
    "/get/users", 
    async ({ orgId, category, search }, { rejectWithValue }) => {
        try {
            const users = await api.get(`/user`, {
                params: {
                    filterBy: category,
                    ...(orgId && { orgId }),
                    ...(search && { search })  // ← add this
                }
            })
            return users.data
        } catch (err: any) {
            return rejectWithValue(err.message)
        }
    }
)


export const shareFile = createAsyncThunk<
    SharedFileType, SharedFileType, { rejectValue: string }
>
    ("/shareFile", async ({ users, file }, { rejectWithValue }) => {
        try {
            console.log(users)
            const fileId = file._id
            const response = (await api.post(`/file/share/${fileId}`, { users }))
            return response.data
        }
        catch (err: any) {
            return rejectWithValue(err.message);
        }
    })

export const getSharedFile = createAsyncThunk<
    { fileName: string, documentType: string }, { fileId: string, token: string }, { rejectValue: string }
>
    (
        "/get/sharedFile", async ({ fileId, token }, { rejectWithValue }) => {
            try {
                const res = await api.get(`file/shared/${fileId}`, {
                    params: { token }
                })
                return res.data.data
            } catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )