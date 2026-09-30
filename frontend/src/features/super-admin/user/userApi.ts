import { createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../../services/api";
import {
  User,
  CreateUserPayload,
  UpdateUserPayload,
} from "./userTypes";
import { BasicResponseType } from "../../types";

export const getUsers = createAsyncThunk <
  BasicResponseType & {data: {
    pagination: {
      currentPage: number,
      hasNextPage: boolean,
      hasPrevPage: boolean,
      limit: number,
      totalCount: number,
      totalPages: number,
    },
    users: User[]}},
  { page?: number, limit?: number,orgId?:string },
  { rejectValue: string }
> ("admin/getAdmins", async ({ limit, page,orgId }, { rejectWithValue }) => {
  try {
    const res = await api.get("/user", {
      params: {
        filterBy: "user",
        page,
        limit,
        ...(orgId && {orgId})

      },
    });
    // console.log(res.data)
    return res.data;
  } catch (err: any) {
    return rejectWithValue(err.message);
  }
});


/* ================= CREATE USER ================= */
export const createUser = createAsyncThunk<
  BasicResponseType & { data: User },
  CreateUserPayload,
  { rejectValue: string }
>("user/create", async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post("/user/create", payload);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(err.message);
  }
});

/* ================= UPDATE USER ================= */
export const updateUser = createAsyncThunk<
  BasicResponseType & { data: User },
  UpdateUserPayload,
  { rejectValue: string }
>("user/update", async ({ id, ...data }, { rejectWithValue }) => {
  try {
    console.log(data.category)
    const body = {
      ...(data.title && { title: data.title }),
      ...(data.role && {role:data.role}),
      ...(data.firstName && { firstName: data.firstName }),
      ...(data.lastName && { lastName: data.lastName }),
      ...(data.position && { position: data.position }),
      ...(data.email && { email: data.email }),
      ...(data.category && { category: data.category }),
      ...(data.phoneNo && { phoneNo: data.phoneNo }),
      ...(data.orgId && { orgId: data.orgId })
    };

    const res = await api.patch(`/user/${id}`, body);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(err.message);
  }
});

/* ================= DELETE USER ================= */
export const deleteUser = createAsyncThunk<
  BasicResponseType & { data: User },
  { id: string; deletionType: "hard" | "transfer" },
  { rejectValue: string }
>("user/delete", async ({ id, deletionType }, { rejectWithValue }) => {
  try {
    const res = await api.delete(`/user/${id}`, { data: { deletionType } });
    return res.data;
  } catch (err: any) {
    return rejectWithValue(err.message);
  }
});
