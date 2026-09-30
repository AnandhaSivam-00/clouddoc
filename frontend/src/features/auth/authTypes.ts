// features/auth/authTypes.ts

import { CategoryTypes } from "../../utils/enums/category.enums";

/* --- User Model (Normalized from Backend) --- */
export interface User {
  userId: string; // Backend sends 'userId' or 'id'
  _id?:string;
  title:string;
  lastName:string;
  firstName: string;
  position:string;
  email:string;
  phoneNo:string;
  notifyVia:"sms" | "whatsapp";
  role: "user" | "super-admin" | "admin" |"";
  currentOrgId?: string,
  category?: CategoryTypes
  currentOrgName?: string,
  lastLoginAt?: Date | null;
  loginAt?:Date |null,
  orgId?:string,
  orgName?:string,
  twoFactor:{
    enabled:boolean
  },
  isActive?:boolean;
  quickAccessIds?:string[]
}

/* --- State --- */
export interface AuthState {
  user: User | null;
  // We need to store userId temporarily because verifyOtp requires it
  twoFactorRequired: boolean;
  email:string;
  loading: boolean;
  error: string | null;
  selectedOrg: string | null,
}

/* --- API Payloads --- */
export interface LoginCredentials {
  email: string;
  password: string;
}

// Backend specifically asks for userId and otp
export interface VerifyOtpPayload {
  userId: string;
  otp: string;
}

export interface SendOtpPayload {
  userId: string;
}