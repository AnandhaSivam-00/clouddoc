import {createSlice} from "@reduxjs/toolkit"

const initialState = {
    loading:true,
    error:null
}

const profileSlice = createSlice({
    name:"profile",
    initialState,
    reducers:{},
})

export const superAdminProfileReducer = profileSlice.reducer