import { createAsyncThunk } from "@reduxjs/toolkit"
import { CreateOrgPayload, Organisation } from "./organisationTypes"
import { api } from "../../../services/api"
import { data } from "react-router-dom"
import { BasicResponseType } from "../../types"


export const createOrganisation = createAsyncThunk
<BasicResponseType & {data:Organisation}, CreateOrgPayload, { rejectValue: string }
>
    (
        "organisation/create", async (payload, { rejectWithValue }) => {
            try {
                const formData = new FormData()
                formData.append("name", payload.name)
                formData.append("themeColor", JSON.stringify(payload.themeColor));
                if (payload.logo) {
                    formData.append("logo", payload.logo)
                }
                const org = await api.post("/organisation", formData, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    }
                })
                return org.data
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )

export const getOrganisations = createAsyncThunk<BasicResponseType & {data:Organisation[]}, void, { rejectValue: string }
>
    (
        "organisation/get", async (_, { rejectWithValue }) => {
            try {
                const organisations = await api.get("/organisation")
                return organisations.data
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )

export const deleteOrganisation = createAsyncThunk<BasicResponseType & {data:Organisation}, { orgId: string }, { rejectValue: string }
>
    (
        "organisation/delete", async ({ orgId }, { rejectWithValue }) => {
            try {
                console.log("orgid",orgId)
                const res= await api.delete(`/organisation/${orgId}`)
                return res.data
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )

export const editOrganisation = createAsyncThunk<BasicResponseType & {data:Organisation}, { id: string, name?: string, logo?: File | null},{rejectValue:string} 
>
    (
        "/organisation/edit", async (payload, { rejectWithValue }) => {
            try {
                const formData = new FormData()
                if (payload.name) formData.append("name", payload.name)
                if (payload.logo) formData.append("logo", payload.logo)

                const editedOrg = await api.patch(`/organisation/${payload.id}`, formData, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    }
                })

                return editedOrg.data
            }
            catch (err: any) {
                return rejectWithValue(err.message)
            }
        }
    )

export const switchOrganisation = createAsyncThunk<
 boolean, {orgId:string,orgName:string},{rejectValue:string}
>
(
    "/switch/organisation", async({orgId,orgName},{rejectWithValue})=>{
        try{
            console.log(orgName)
            await api.patch(`/organisation/switch/${orgId}`,{orgName})
            return true;
        }
        catch(err:any){
            return rejectWithValue(err.message)
        }
    }
)