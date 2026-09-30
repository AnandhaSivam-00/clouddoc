import { createAsyncThunk } from "@reduxjs/toolkit"
import { BasicResponseType } from "../types"
import { SharedPolicyDetails, SharedPolicyFileStats, SharePolicyFileToUsers_ReqPayload } from "./policyType"
import { api } from "../../services/api"
import { Status } from "../../pages/share-policy-management/components/FileDetails"

export const verifyPolicyToken = createAsyncThunk<
    BasicResponseType & { data: SharedPolicyDetails }, { fileId: string, token: string }, { rejectValue: string }
>
    ("verify/token", async ({ fileId, token }, { rejectWithValue }) => {
        try {
            const res = await api.post(`/file/policy/verify/token/${fileId}`, { token })
            return res.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    })

export const statusUpdateOfSharedPolicy = createAsyncThunk<
    BasicResponseType & { data: SharedPolicyDetails }, { fileId: string, email: string, token: string, status: "agreed" | "disagreed" }, { rejectValue: string }
>
    ("status/update", async ({ email, fileId, status, token }, { rejectWithValue }) => {
        try {
            const res = await api.post(`/file/policy/status/update/${fileId}`, { email, status, token })
            return res.data
        } catch (err: any) {
            return rejectWithValue(err.message)
        }
    })


export const getSharedPolicyFileStats = createAsyncThunk<
    BasicResponseType & { data: SharedPolicyFileStats }, { orgId?: string, limit?: number, page?: number, fileName?: string }, { rejectValue: string }
>
    ("/get/sharedPolicyFiles/stats", async ({ orgId, fileName, limit, page }, { rejectWithValue }) => {
        try {
            const res = await api.get(`/file/policy/stats`, {
                params: {
                    ...(limit && { limit }),
                    ...(page && { page }),
                    ...(fileName && { fileName }),
                    ...(orgId && { orgId })
                }
            })
            return res.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    })

export const getSharedPolicyFileDetails = createAsyncThunk<
    BasicResponseType & {
        data: {
            data: SharedPolicyDetails[],
            pagination: {
                page: number,
                limit: number,
                totalRecords: number,
                totalPages: number
            }
        }
    }, {  orgId?:string,fileId: string, limit?: number, page?: number,status?:Status }, { rejectValue: string }
>
    ("/get/sharedPolicyFile/details", async ({ fileId, orgId,limit,page,status }, { rejectWithValue }) => {
        try {
            const res = await api.get(`file/policy/${fileId}`,{params:{
                ...(limit && {limit}),
                ...(page && {page}),
                ...(status && {status}),
                ...(orgId && {orgId})
            }})
            return res.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    })

export const deleteSharedPolicyFiles = createAsyncThunk<
    BasicResponseType & {
        data: {
            deletedFiles: {
                acknowledged: boolean, deletedCount: number
            },
            files: string[]
        }
    }, { orgId: string, files: string[] }, { rejectValue: string }
>
    ("/delete/sharedPolicyFile", async ({ files, orgId }, { rejectWithValue }) => {
        try {
            const res = await api.delete(`file/policy/${orgId}`, { data: { files } })
            return res.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    })


export const sharePolicyFileToUsers = createAsyncThunk<
    BasicResponseType & { data: SharedPolicyDetails }, { fileId: string, reqPayload: SharePolicyFileToUsers_ReqPayload }, { rejectValue: string }
>(
    "share/policyFile", async ({ reqPayload, fileId }, { rejectWithValue }) => {
        try {
            console.log(reqPayload)
            const res = await api.post(`/file/policy/share/${fileId}`, { emails: reqPayload.emails, fileName: reqPayload.fileName, fileType: reqPayload.fileType, expiresAt: reqPayload.expiresAt,orgId:reqPayload.orgId })
            return res.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    }
)