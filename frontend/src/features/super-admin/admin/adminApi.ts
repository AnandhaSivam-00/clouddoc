import { createAsyncThunk } from "@reduxjs/toolkit";
import { Admin, createAdminPayload, EditAdminPayload } from "./adminTypes";
import { api } from "../../../services/api";
import { BasicResponseType } from "../../types";

export const createAdmin = createAsyncThunk
  <BasicResponseType & { data: Admin }, createAdminPayload, { rejectValue: string }
  >(
    "/admin/create", async (payload, { rejectWithValue }) => {
      try {
        const admin = await api.post("/user/create", {
          title: payload.title,
          firstName: payload.firstName,
          lastName: payload.lastName,
          position: payload.position,
          email: payload.email,
          role: "admin",
          ...(payload.phoneNo && { phoneNo: payload.phoneNo }),
          orgId: payload.orgId,
          category: payload.category,
        })
        return admin.data
      }
      catch (err: any) {
        return rejectWithValue(err.message);
      }
    }
  )

export const getAdmins = createAsyncThunk<
  BasicResponseType & {
    data: {
      filter(arg0: (admin: any) => boolean): import("react").SetStateAction<Admin[]>;
      pagination: {
        currentPage: number,
        hasNextPage: boolean,
        hasPrevPage: boolean,
        limit: number,
        totalCount: number,
        totalPages: number,
      },
      users: Admin[]
    }
  },
  {page?:number,limit?:number,orgId?:string},
  { rejectValue: string }
>("admin/getAdmins", async ({limit,page,orgId}, { rejectWithValue }) => {
  try {
    const res = await api.get("/user", {
      params: {
        filterBy: "admin",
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

export const deleteAdmin = createAsyncThunk<
  BasicResponseType & { data: Admin },
  { id: string },
  { rejectValue: string }
>("admin/delete", async ({ id }, { rejectWithValue }) => {
  try {
    const res = await api.delete(`/user/${id}`);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(`Failed to delete ${err.message}`);
  }
});

export const editAdmin = createAsyncThunk<
  BasicResponseType & { data: Admin },
  EditAdminPayload,
  { rejectValue: string }
>("admin/update", async ({ id, firstName, lastName, position, title, email, phoneNo, orgId, category, role }, { rejectWithValue }) => {
  try {
    const body = {
      ...(orgId && {orgId}),
      ...(title && { title }),
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(position && { position }),
      ...(email && { email }),
      ...(phoneNo && { phoneNo }),
      ...(role && { role }),
      ...(category && { category }),
    };

    const res = await api.patch(`/user/${id}`, body);
    // console.log(res.data)
    return res.data;
  } catch (err: any) {
    return rejectWithValue(err.message);
  }
});

export const getSharedFilesCount = createAsyncThunk<
  BasicResponseType & { data: number }, { orgId: string }, { rejectValue: string }
>
  ("/admin/sharedFilesCount", async ({ orgId }, { rejectWithValue }) => {
    try {
      const res = await api.get(`/organisation/${orgId}/sharedfilesCount`)
      // console.log(res.data)
      return res.data
    }
    catch (err: any) {
      return rejectWithValue(err.message)
    }
  })