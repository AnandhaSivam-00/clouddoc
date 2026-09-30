import { createSlice } from "@reduxjs/toolkit"
import { EmailState } from "./emailTypes"
import { getEmailContent, getEmailLogs, getEmailStats } from "./emailApi"

const initialState: EmailState = {
    data: {
        stats: {
            opens: 0,
            blocked: 0,
            clicks: 0,
            date: undefined,
            delivered: 0,
            hardBounces: 0,
            invalid: 0,
            requests: 0,
            softBounces: 0,
            spamReports: 0,
            uniqueClicks: 0,
            uniqueOpens: 0,
            unsubscribed: 0
        },
        logs: [],
        content: {
            body: "",
            attachmentCount: 0,
            datte: "",
            email: "",
            events: [],
            subject: "",
            templateId: null
        }
    },
    loading: false,
    emailContentLoading: false,
    error: null,
    hasMore: false,
    logLoading:false,
    nextOffset: 1
}

const emailSlice = createSlice({
    name: "email",
    initialState,
    reducers: {
        clearEmailContent: (state) => {
            state.data.content = {
                body: "",
                attachmentCount: 0,
                datte: "",
                email: "",
                events: [],
                subject: "",
                templateId: null
            }
        }
    },
    extraReducers(builder) {
        builder
            .addCase(getEmailStats.pending, (state) => {
                state.loading = true;
                state.loading=true
                state.error = null;
            })
            .addCase(getEmailStats.fulfilled, (state, action) => {
                state.loading = false;
                state.logLoading=false
                state.error = null;
                state.data.stats = action.payload.data
            })
            .addCase(getEmailStats.rejected, (state, action) => {
                state.loading = false;
                state.logLoading=false
                state.error = action.payload as string;
            })
            .addCase(getEmailLogs.pending, (state) => {
                state.logLoading = true;
                state.error = null;
            })
            .addCase(getEmailLogs.fulfilled, (state, action) => {
                state.logLoading = false;
                state.error = null;
                state.data.logs = action.payload.data.logs
                state.hasMore = action.payload.data.hasMore
            })
            .addCase(getEmailLogs.rejected, (state, action) => {
                state.logLoading = false;
                state.error = action.payload as string;
            })
            .addCase(getEmailContent.pending, (state) => {
                state.error = null;
                state.emailContentLoading = true
            })
            .addCase(getEmailContent.fulfilled, (state, action) => {
                state.data.content = action.payload.data
                state.emailContentLoading = false
            })
            .addCase(getEmailContent.rejected, (state, action) => {
                state.loading = false;
                state.emailContentLoading = false
                state.error = action.payload as string;
            })
    },

})

export const emailReducer = emailSlice.reducer

export const { clearEmailContent } = emailSlice.actions