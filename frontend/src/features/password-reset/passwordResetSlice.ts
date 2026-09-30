import { createSlice } from '@reduxjs/toolkit'
import { PasswordResetState } from './passwordResetType'
import { resetPassword, sendPasswordResetToken, verifyPasswordResetToken } from './passwordResetApi'
import { TruckElectric } from 'lucide-react'

const initialState: PasswordResetState = {
    data: {},
    loading: false,
    error: null,
    showTokenInput: false,
    showPasswordInut: false
}

const passwordResetSlice = createSlice({
    name: "passwordReset",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(sendPasswordResetToken.pending, (state) => {
                state.loading = true
                state.error = null
            })
            .addCase(sendPasswordResetToken.fulfilled, (state, action) => {
                state.loading = false
                state.data = action.payload.data
                state.error = null
                state.showTokenInput = true
            })
            .addCase(sendPasswordResetToken.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string
                state.showTokenInput = action.payload === "Token is already send"
            })

            .addCase(verifyPasswordResetToken.pending, (state) => {
                state.loading = true
                state.error = null
            })
            .addCase(verifyPasswordResetToken.fulfilled, (state, action) => {
                state.loading = false
                state.data = action.payload.data
                state.showPasswordInut = true
                state.showTokenInput = false
            })
            .addCase(verifyPasswordResetToken.rejected, (state, action) => {
                state.loading = false
                state.error = action.payload as string
                state.showPasswordInut = false
                state.showTokenInput = true
            })
            .addCase(resetPassword.pending, (state) => {
                state.loading = true
                state.error = null
            })
            .addCase(resetPassword.fulfilled, (state, action) => {
                state.loading = false
                state.error = null
                state.data = action.payload.data
                state.showPasswordInut = false
                state.showTokenInput = false
            })
            .addCase(resetPassword.rejected, (state, action) => {
                state.loading = false
                state.error = action.payload as string
                state.showPasswordInut = true
                state.showTokenInput = false
            })
    }
})

export const passwordResetReducer = passwordResetSlice.reducer