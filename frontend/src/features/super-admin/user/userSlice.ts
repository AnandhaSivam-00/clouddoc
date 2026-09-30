import { createSlice } from "@reduxjs/toolkit";
import { UserState } from "./userTypes";
import { createUser, deleteUser, getUsers, updateUser } from "./userApi";

const initialState: UserState = {
    users: [],
    loading: false,
    error: null,
    message: null
}

const userSlice = createSlice({
    name: "user",
    initialState,
    reducers: {},
    extraReducers: builder => {
        builder
            // Get Users
            .addCase(getUsers.pending, (state) => {
                state.loading = true
                state.error = null
            })
            .addCase(getUsers.fulfilled, (state, action) => {
                state.loading = false
                state.error = null
                state.users = action.payload.data.users
                state.message = action.payload.message
            })
            .addCase(getUsers.rejected, (state, action) => {
                state.users = []
                state.loading = false
                state.error = action.payload as string
            })

            // Create User
            .addCase(createUser.pending, (state) => {
                state.loading = true;
                state.error = null
            })
            .addCase(createUser.fulfilled, (state, action) => {
                state.loading = false
                state.error = null
                state.users.unshift(action.payload.data)
                state.message = action.payload.message
            })
            .addCase(createUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            })

            // Update User
            .addCase(updateUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateUser.fulfilled, (state, action) => {
                state.loading = false
                state.error = null
                state.message = action.payload.message
                const updatedUser = action.payload.data

                if (updatedUser.role === "admin") {
                    // Remove from users array if promoted to admin
                    state.users = state.users.filter(user => user._id !== updatedUser._id)
                } else {
                    // Update in place for other changes
                    const index = state.users.findIndex(user => user._id === updatedUser._id)
                    if (index !== -1) {
                        state.users[index] = updatedUser
                    }
                }
            })
            .addCase(updateUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            })

            // Delete User

            .addCase(deleteUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(deleteUser.fulfilled, (state, action) => {
                state.loading = false;
                state.error = null;
                state.message = action.payload.message
                state.users = state.users.filter(user => user._id !== action.payload.data._id)
            })
            .addCase(deleteUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            });

    }
})

export const userReducer = userSlice.reducer