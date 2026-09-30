import { createSlice } from "@reduxjs/toolkit";
import { SharedFileState, SharedFileType } from "./file.shareTypes";

const initialState: SharedFileState = {
 sharedFile:[],
 loading:true,
 error:null
}

const sharedFileSlice = createSlice({
    name:"sharedFile",
    initialState,
    reducers:{},
    extraReducers: builder =>{
    
    }
})

export const sharedFileReducer = sharedFileSlice.reducer