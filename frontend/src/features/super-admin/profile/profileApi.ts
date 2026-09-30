import { createAsyncThunk } from "@reduxjs/toolkit"
import { UpdatePasswordPayloadType } from "./profileTypes"
import { api } from "../../../services/api"
import { User } from "../../auth/authTypes"
import { BasicResponseType } from "../../types"


export const updatePassword = createAsyncThunk<
    boolean, UpdatePasswordPayloadType, { rejectValue: string }
>
    (
        "/update/password", async ({ currentPassword, newPassword }, { rejectWithValue }) => {
            try {
                await api.patch("/auth/update-password", { currentPassword, newPassword })
                return true
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )

export const changeStatusOf2FA = createAsyncThunk<
    boolean, { isEnabled: boolean }, { rejectValue: string }
>
    (
        "/change/status/2FA", async ({ isEnabled }, { rejectWithValue }) => {
            try {
                console.log(isEnabled)
                await api.patch("/user/change/2FA", { isEnabled })
                return true
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )

export const updateProfile = createAsyncThunk<
    BasicResponseType & {data:User}, { userId: string, title?: string, firstName?:string,lastName?:string, email?: string,phoneNo?:string }, { rejectValue: string }
>
    (
        "/update/profile", async ({ userId, firstName,lastName,title, email,phoneNo }, { rejectWithValue }) => {
            try {

                const id = userId;
                const res = await api.patch(`/user/${id}`, {
                    ...(title && { title }),
                    ...(firstName && { firstName }),
                    ...(lastName && { lastName }),
                    ...(title && { title }),
                    ...(email && { email }),
                    ...(phoneNo && { phoneNo }),
                })
                return res.data
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )

export const updateNotifyVia = createAsyncThunk
    <BasicResponseType & {data:User}, { via: "sms" | "whatsapp" }, { rejectValue: string }>
    (
        "update/notifyVia", async ({ via }, { rejectWithValue }) => {
            try {
                const res = await api.patch("/user/update-notify", { via })
                return res.data
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )