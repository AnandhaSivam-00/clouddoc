import { createSlice, createAsyncThunk, createSelector, PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";
import type { AuthState, User, LoginCredentials, VerifyOtpPayload, SendOtpPayload } from "./authTypes";
import { api } from "../../services/api";
import { updateNotifyVia, updateProfile } from "../super-admin/profile/profileApi";
import { pushNotificationManager } from "../../services/pushNotificationManager";

const initialState: AuthState = {
  user: null,
  email: "",
  twoFactorRequired: false,
  selectedOrg: null,
  loading: false,
  error: null,
};

/* ---------------- THUNKS ---------------- */

export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }: LoginCredentials, thunkAPI) => {
    try {
      const res = await api.post("/auth/login", { email, password });
      const { data } = res.data; // Destructure to get the actual data object

      // CASE 1: 2FA Required - userId comes directly from data
      if (data.twoFactorRequired) {
        return {
          requires2FA: true,
          userId: data.userId,
          user: null,
          email: email,
        };
      }

      // CASE 2: No 2FA - user object is nested in data.user
      // Backend returns: { user: { id, role, name } }
      const userData = data.user;
      return {
        requires2FA: false,
        userId: null,
        user: {
          ...userData,
          userId: userData.userId || userData.id, // Normalize id -> userId
        },
        email: email,
      };
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.response?.data?.message || "Login failed");
    }
  }
);

export const sendOtp = createAsyncThunk(
  "auth/send-otp",
  async ({ userId }: SendOtpPayload, thunkAPI) => {
    try {
      const res = await api.post("/auth/send-otp", { userId });
      return res.data;
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.response?.data?.message || "Failed to send OTP");
    }
  }
);

// FIX 2: Properly type the return value
export const verifyOtp = createAsyncThunk<
  User,
  VerifyOtpPayload,
  { rejectValue: string }
>(
  "auth/verify-otp",
  async ({ userId, otp }, thunkAPI) => {
    try {
      const res = await api.post("/auth/verify-otp", { userId, otp });
      const userData = res.data.data.user;

      // FIX 3: Ensure userId is normalized in the returned user object
      return {
        ...userData,
        userId: userData.userId || userData.id,
      };
    } catch (err: any) {
      return thunkAPI.rejectWithValue(err.response?.data?.message || "Invalid OTP");
    }
  }
);

// FIX 4: Properly type the return value
export const checkMe = createAsyncThunk<
  User,
  void,
  { rejectValue: string | null }
>(
  "auth/me",
  async (_, thunkAPI) => {
    try {
      const res = await api.get("/auth/me");
      const userData = res.data.data;

      // FIX 5: Normalize userId from backend response
      return {
        ...userData,
        userId: userData.userId || userData.id,
      };
    } catch {
      return thunkAPI.rejectWithValue(null);
    }
  }
);

export const logoutUser = createAsyncThunk("auth/logout", async (_, thunkAPI) => {
  try {
    await pushNotificationManager.unsubscribe();
    await api.post("/auth/logout");
    return true;
  } catch (err: any) {
    await pushNotificationManager.subscribe();
    return thunkAPI.rejectWithValue(err.response?.data?.message || "Logout failed");
  }
});

/* ---------------- SLICE ---------------- */

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    updateOrgDetails:(state,action :PayloadAction<{_id:string,name:string}>)=>{
      if(!state.user) return;
      state.user.currentOrgId=action.payload._id;
      state.user.currentOrgName =action.payload.name
    },
    // FIX 6: Add reset action for manual logout
    resetAuth: (state) => {
      return initialState;
    },
    updateSelectedOrg: (state, action) => {
      if(action.payload === 'all') {
        state.selectedOrg = null
      }
      else {
        state.selectedOrg = action.payload as string;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // LOGIN
      .addCase(login.pending, (state) => {
        if (!state.loading) state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.email = action.payload.email;

        if (action.payload.requires2FA) {
          state.twoFactorRequired = true;
          state.user = null;
        } else {
          state.twoFactorRequired = false;
          state.user = action.payload.user;
        }
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        // FIX 7: Clear sensitive data on failed login
        state.twoFactorRequired = false;
      })

      // SEND OTP
      .addCase(sendOtp.pending, (state) => {
        if (!state.loading) state.loading = true;
        state.error = null; // FIX 8: Clear previous errors
      })
      .addCase(sendOtp.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(sendOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string; // FIX 9: Capture error message
      })

      // VERIFY OTP
      .addCase(verifyOtp.pending, (state) => {
        if (!state.loading) state.loading = true;
        state.error = null;
      })
      .addCase(verifyOtp.fulfilled, (state, action) => {
        state.loading = false;
        state.twoFactorRequired = false;
        state.user = action.payload;
        state.email = ""; // FIX 10: Clear email after successful login
      })
      .addCase(verifyOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        // FIX 11: Keep tempUserId so user can retry, don't clear it
      })

      // ME
      .addCase(checkMe.pending, (state) => {
        if (!state.loading) state.loading = true;
      })
      .addCase(checkMe.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.twoFactorRequired = false;
      })
      .addCase(checkMe.rejected, (state) => {
        state.user = null;
        state.loading = false;
        // FIX 12: Don't clear error here, let components handle it
      })

      .addCase(updateProfile.fulfilled, (state, action) => {
        console.log(action.payload)
        state.user = {
          ...state.user,
          ...action.payload.data,
        };

      })

      .addCase(updateNotifyVia.fulfilled,(state,action)=>{
        state.user = action.payload.data
      })

      // LOGOUT
      .addCase(logoutUser.fulfilled, () => initialState)
      .addCase(logoutUser.rejected, (state, action) => {
        // FIX 13: Clear auth even if logout API fails
        state.error = action.payload as string;
        return initialState;
      });
  },
});

export const { 
  clearError, 
  resetAuth,
  updateSelectedOrg
} = authSlice.actions;

export const authUser = createSelector(
  (state: RootState) => state.auth.user,
  (user) => user
);

export const authEmail = createSelector(
  (state: RootState) => state.auth.email,
  (email) => email
)
export const authLoading = (state: RootState) => state.auth.loading;
export const authError = (state: RootState) => state.auth.error;
export const selectIsTwoFactorRequired = (state: RootState) => state.auth.twoFactorRequired;
export const selectIsTwoFactorEnabled = (state: RootState) => state.auth.user?.twoFactor?.enabled ?? false;

export const authCredentials = createSelector(
  (state: RootState) => state.auth.email,
  (email) => ({ email })
);

export const selectOrgId = (state: RootState) => state.auth.user?.currentOrgId
export const selectOrgName = (state: RootState) => state.auth.user?.currentOrgName
export const selectedOrg = (state: RootState) => state.auth.selectedOrg;
export const authReducer = authSlice.reducer;
export const {updateOrgDetails} = authSlice.actions