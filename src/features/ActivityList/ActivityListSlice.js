import { createSlice } from "@reduxjs/toolkit";
import {
  fetchMemberActivityList,
  fetchAllMemberActivityForExport,
} from "./ActivityListThunk";

const initialState = {
  data: [],
  totalRecords: 0,
  loading: false,
  error: null,
  exportData: [],
};

const activitySlice = createSlice({
  name: "activity",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // --- Paginated Fetch ---
      .addCase(fetchMemberActivityList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMemberActivityList.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload.data;
        state.totalRecords = action.payload.totalRecords;
      })
      .addCase(fetchMemberActivityList.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload || "Failed to load member activity list";
      })

      // --- Export Full ---
      .addCase(
        fetchAllMemberActivityForExport.fulfilled,
        (state, action) => {
          state.exportData = action.payload;
        }
      );
  },
});

/* ----------------- SELECTORS ----------------- */
export const selectActivityData = (state) => state.activityList.data;
export const selectActivityTotal = (state) => state.activityList.totalRecords;
export const selectActivityLoading = (state) => state.activityList.loading;
export const selectActivityError = (state) => state.activityList.error;
export const selectActivityExportData = (state) => state.activityList.exportData;

export default activitySlice.reducer;


export {
  fetchMemberActivityList,
  fetchAllMemberActivityForExport,
};
