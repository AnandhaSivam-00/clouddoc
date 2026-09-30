import {createAsyncThunk} from "@reduxjs/toolkit"
import { EmailContentResponseType, EmailLogParams, EmailLogResponseType, EmailLogType, EmailStatsType } from "./emailTypes"
import { api } from "../../../services/api"
import { BasicResponseType } from "../../types"

export const getEmailStats = createAsyncThunk 
<
 BasicResponseType & {data:EmailStatsType},{startDate:string,endDate:string},{rejectValue:string}
>
("/get/email/stats",async({startDate,endDate},{rejectWithValue})=>{
    try{
        const res = await api.get("/email/stats",{
            params:{
                startDate,
                endDate
            }
        })
        return res.data

    }catch(error:any){
        return rejectWithValue(error.message)
    }
})

export const getEmailLogs = createAsyncThunk<
BasicResponseType & { data: EmailLogResponseType},EmailLogParams,{rejectValue:string}
>
(
    "/get/email/logs",async({limit,days,email,endDate, event,messageId,offset,sort,startDate,tags,templateId},{rejectWithValue})=>{
        try{
            const res = await api.get("/email/logs",{params:{
                limit,
                days,
                email,
                startDate,
                endDate,
                event,
                messageId,
                offset,
                sort,
                tags,
                templateId
            }})
            // console.log(res.data)
            return res.data
        }
        catch(err:any){
            return rejectWithValue(err.message)
        }
    }
)

export const getEmailContent = createAsyncThunk
<
 BasicResponseType & {data:EmailContentResponseType},{messageId:string},{rejectValue:string}
>
("/get/emailConten",async({messageId},{rejectWithValue})=>{
    try{
        const res = await api.get(`/email/content/${messageId}`)
        return res.data
    }
    catch(err:any){
        return rejectWithValue(err.message)
    }
})