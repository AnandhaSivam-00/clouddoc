import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { getNotifications } from "./notifyApi";

import { RootState } from "../../store";

import { BasicErrorType } from "../types";
import { NotificationState, NotificationItem } from "./notifyTypes";


const initialState: NotificationState = {
    notifications: [],
    newNotifications: [],
    loading: false,
    error: null,
    hasMore: true,
    page: 0,
    limit: 10,
    totalMessages: 0,
    message: null
};

const notificationSlice = createSlice({
    name: "notification",
    initialState,
    reducers: {
        addNotification: (state, action: PayloadAction<NotificationItem>) => {
            if(!(state.notifications.some((notification) => notification.id === action.payload.id))) {
                state.newNotifications.unshift(action.payload);
                state.newNotifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            }
        },
        clearNotifications: (state) => {
            state.notifications = [];
            state.newNotifications = [];
            state.page = 0;
            state.totalMessages = 0;
            state.hasMore = true;
            state.message = null;
        }
    },
    extraReducers: (builder) => {
        // Get Notifications
        builder
            .addCase(getNotifications.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getNotifications.fulfilled, (state, action) => {
                const data = action.payload.data;
                state.loading = false;
                
                if(action.meta.arg.direction === 'after') {
                    // If direction is 'after', we are fetching "pending/new" notifications
                    // Add them to newNotifications if not already present
                    const newItems = data.notifications.filter(newItem => 
                        !state.newNotifications.some(existing => existing.id === newItem.id) &&
                        !state.notifications.some(existing => existing.id === newItem.id)
                    );
                    
                    state.newNotifications = [...newItems, ...state.newNotifications];
                    
                    // Sort newNotifications
                    state.newNotifications.sort((a, b) => 
                        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
                    );
                } 
                else {
                    if(data.pagination.page === 0) {
                        state.notifications = data.notifications;
                    } 
                    else {
                        if(state.newNotifications.length > 0) {
                            // filter out any notifications from the newNotifications that are already in the fetched data
                            const filteredNewNotifications = state.newNotifications.filter(newItem => 
                                !data.notifications.some(fetchedItem => fetchedItem.id === newItem.id)
                            );
                            state.notifications.push(...data.notifications);
                            state.newNotifications = filteredNewNotifications;
                        }
                        else {
                            state.notifications.push(...data.notifications);
                        }
                    }

                    // Sort the notifications array after adding new items
                    state.notifications.sort((a, b) =>
                        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
                    );

                    state.hasMore = data.pagination.hasNext;
                    state.page = data.pagination.page;
                    state.totalMessages = data.pagination.total;
                    state.message = action.payload.message;
                }
                
                state.error = null;
            })
            .addCase(getNotifications.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as BasicErrorType;
                state.message = action.payload?.message || null;
            });
    },
});

export const { addNotification, clearNotifications } = notificationSlice.actions;
export const notifyReducer = notificationSlice.reducer;

export const notifyData = (state: RootState) => state.notify;
export const socketNotifications = (state: RootState) => state.notify.newNotifications;