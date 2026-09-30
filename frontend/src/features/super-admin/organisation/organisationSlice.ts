import { createSlice } from "@reduxjs/toolkit";
import { OrganisationState } from "./organisationTypes";
import {
  createOrganisation,
  getOrganisations,
  deleteOrganisation,
  editOrganisation,
} from "./organisationApi";
import { RootState } from "../../../store";

const initialState: OrganisationState = {
  organisations: [],
  loading: false,
  error: null,
};

const organisationSlice = createSlice({
  name: "organisation",
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder

      /* ================= CREATE ORGANISATION ================= */
      .addCase(createOrganisation.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createOrganisation.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.organisations.unshift(action.payload.data);
      })
      .addCase(createOrganisation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to create organisation";
      })

      /* ================= GET ORGANISATIONS ================= */
      .addCase(getOrganisations.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getOrganisations.fulfilled, (state, action) => {
        state.loading = false;
        state.organisations = action.payload.data;
      })
      .addCase(getOrganisations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch organisations";
      })

      /* ================= EDIT ORGANISATION ================= */
      .addCase(editOrganisation.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editOrganisation.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.organisations.findIndex(
          org => org._id === action.payload.data._id
        );
        if (index !== -1) {
          state.organisations[index] = action.payload.data;
        }
      })
      .addCase(editOrganisation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to update organisation";
      })

      /* ================= DELETE ORGANISATION ================= */
      .addCase(deleteOrganisation.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteOrganisation.fulfilled, (state, action) => {
        state.loading = false;
        state.organisations = state.organisations.filter(org => org._id != action.payload.data._id)
      })
      .addCase(deleteOrganisation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to delete organisation";
      });
  },
});

export const organisationReducer = organisationSlice.reducer;
export const organisationDetails = (state:RootState)=> state.org.organisations 
