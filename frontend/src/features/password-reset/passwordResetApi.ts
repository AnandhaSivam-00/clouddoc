import { createAsyncThunk } from "@reduxjs/toolkit";
import { BasicResourceDataType } from "../permissions/permissionTypes";
import { api } from "../../services/api";
import { BasicResponseType } from "../types";

export const sendPasswordResetToken = createAsyncThunk<
    BasicResponseType & {data:any}, { email: string }, { rejectValue: string }
>(
    "/send/prt", async ({ email }, { rejectWithValue }) => {
        try {
            const res = await api.post("/auth/send-prt", { email })
            return res.data
        }
        catch (err: any) {
            return rejectWithValue(err.message)
        }
    }
)

export const verifyPasswordResetToken = createAsyncThunk<
BasicResponseType & {data:any},{email:string,token:string},{rejectValue:string}
>
("/verify/prt",async({email,token},{rejectWithValue})=>{
    try{
        const res = await api.post("/auth/verify-prt",{email,token})
        return res.data
    }
    catch(err:any){
        return rejectWithValue(err.message)
    }
})

export const resetPassword = createAsyncThunk<
BasicResponseType & {data:any},{email:string,newPassword:string,confirmPassword:string},{rejectValue:string}
>
("/reset/password",async({email,newPassword,confirmPassword},{rejectWithValue})=>{
    try{
        const res = await api.post("/auth/reset/password",{email,newPassword,confirmPassword})
        return res.data
    }
    catch(err:any){
        return rejectWithValue(err.message)
    }
})