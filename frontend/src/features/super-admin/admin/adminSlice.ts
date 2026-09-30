import { createSlice } from "@reduxjs/toolkit";
import { AdminState } from "./adminTypes";
import {
  createAdmin,
  getAdmins,
  deleteAdmin,
  editAdmin,
} from "./adminApi";

const initialState: AdminState = {
  admins: [],
  pagination: {
    currentPage: 1,
    hasNextPage: false,
    limit: 10,
    totalCount: 0,
    totalPages: 0
  },
  loading: true,
  error: null
};

const adminSlice = createSlice({
  name: "admin",
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder

      /* ================= CREATE ADMIN ================= */
      .addCase(createAdmin.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.admins.unshift(action.payload.data);
      })
      .addCase(createAdmin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to create admin";
      })

      /* ================= GET ADMINS ================= */
      .addCase(getAdmins.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getAdmins.fulfilled, (state, action) => {
        state.loading = false;
        state.admins = action.payload.data.users;
        state.pagination = action.payload.data.pagination

      })
      .addCase(getAdmins.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch admins";
      })

      /* ================= EDIT ADMIN ================= */
      .addCase(editAdmin.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const updatedAdmin = action.payload.data

        if (updatedAdmin.role === "user") {
          // Remove from admins array if demoted to user
          state.admins = state.admins.filter(admin => admin._id !== updatedAdmin._id)
        } else {
          // Update in place for other changes
          const index = state.admins.findIndex(admin => admin._id === updatedAdmin._id)
          if (index !== -1) {
            state.admins[index] = updatedAdmin
          }
        }
      })
      .addCase(editAdmin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to update admin";
      })

      /* ================= DELETE ADMIN ================= */
      .addCase(deleteAdmin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteAdmin.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.admins = state.admins.filter(admin => admin._id != action.payload.data._id)
      })
      .addCase(deleteAdmin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to Delete Admin";
      })
  },
});

export const adminReducer = adminSlice.reducer;
