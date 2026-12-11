import { createSlice } from "@reduxjs/toolkit";
import {
  fetchActivityList as thunkFetchActivityList,
  fetchAllActivitiesForExport as thunkFetchAllActivitiesForExport,
  fetchActivityCategories as thunkFetchActivityCategories,
  fetchActivitySubCategories as thunkFetchActivitySubCategories,
  saveActivity as thunkSaveActivity,
  editActivity as thunkEditActivity,
  fetchActivityById as thunkFetchActivityById,   // ✅ Added
} from "./ManageActivityThunk";

const initialState = {
  data: [],
  totalRecords: 0,
  loading: false,
  error: null,
  exportData: [],
  categories: [],
  subCategories: [],

  saveLoading: false,
  saveSuccessMessage: "",
  saveErrorMessage: "",

  editLoading: false,
  editSuccessMessage: "",
  editErrorMessage: "",

  // ✅ New State For Activity Details
  selectedActivity: null,
  selectedActivityLoading: false,
};

const manageActivitySlice = createSlice({
  name: "manageActivity",
  initialState,
  reducers: {
    resetSaveActivityState: (state) => {
      state.saveLoading = false;
      state.saveSuccessMessage = "";
      state.saveErrorMessage = "";
    },
    resetEditActivityState: (state) => {
      state.editLoading = false;
      state.editSuccessMessage = "";
      state.editErrorMessage = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(thunkFetchActivityList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(thunkFetchActivityList.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload.data;
        state.totalRecords = action.payload.totalRecords;
      })
      .addCase(thunkFetchActivityList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load activities";
      })
      
      .addCase(thunkFetchAllActivitiesForExport.fulfilled, (state, action) => {
        state.exportData = action.payload;
      })
      
      .addCase(thunkFetchActivityCategories.fulfilled, (state, action) => {
        state.categories = action.payload || [];
      })
      
      .addCase(thunkFetchActivitySubCategories.fulfilled, (state, action) => {
        state.subCategories = action.payload || [];
      })

      .addCase(thunkSaveActivity.pending, (state) => {
        state.saveLoading = true;
        state.saveSuccessMessage = "";
        state.saveErrorMessage = "";
      })
      .addCase(thunkSaveActivity.fulfilled, (state, action) => {
        state.saveLoading = false;
        state.saveSuccessMessage = action.payload?.successMessage || "Activity saved successfully";
      })
      .addCase(thunkSaveActivity.rejected, (state, action) => {
        state.saveLoading = false;
        state.saveErrorMessage = action.payload || "Failed to save activity";
      })

      .addCase(thunkEditActivity.pending, (state) => {
        state.editLoading = true;
        state.editSuccessMessage = "";
        state.editErrorMessage = "";
      })
      .addCase(thunkEditActivity.fulfilled, (state, action) => {
        state.editLoading = false;
        state.editSuccessMessage = action.payload?.successMessage || "Activity updated successfully";
      })
      .addCase(thunkEditActivity.rejected, (state, action) => {
        state.editLoading = false;
        state.editErrorMessage = action.payload || "Failed to update activity";
      })

      // =====================================================
      // ✅ NEW: Fetch Single Activity By ID
      // =====================================================
      .addCase(thunkFetchActivityById.pending, (state) => {
        state.selectedActivityLoading = true;
        state.selectedActivity = null;
      })
      .addCase(thunkFetchActivityById.fulfilled, (state, action) => {
        state.selectedActivityLoading = false;
        state.selectedActivity = action.payload || null;
      })
      .addCase(thunkFetchActivityById.rejected, (state) => {
        state.selectedActivityLoading = false;
        state.selectedActivity = null;
      });
  },
});

// --- Selectors ---
export const selectManageActivityState = (state) => state.manageActivity;
export const selectActivities = (state) => state.manageActivity.data;
export const selectTotalRecords = (state) => state.manageActivity.totalRecords;
export const selectLoading = (state) => state.manageActivity.loading;
export const selectError = (state) => state.manageActivity.error;
export const selectExportData = (state) => state.manageActivity.exportData;
export const selectCategories = (state) => state.manageActivity.categories;
export const selectSubCategories = (state) => state.manageActivity.subCategories;

export const selectSaveLoading = (state) => state.manageActivity.saveLoading;
export const selectSaveSuccessMessage = (state) => state.manageActivity.saveSuccessMessage;
export const selectSaveErrorMessage = (state) => state.manageActivity.saveErrorMessage;

export const selectEditLoading = (state) => state.manageActivity.editLoading;
export const selectEditSuccessMessage = (state) => state.manageActivity.editSuccessMessage;
export const selectEditErrorMessage = (state) => state.manageActivity.editErrorMessage;

// ✅ New selectors
export const selectSelectedActivity = (state) => state.manageActivity.selectedActivity;
export const selectSelectedActivityLoading = (state) => state.manageActivity.selectedActivityLoading;

// --- Reducer actions ---
export const { resetSaveActivityState, resetEditActivityState } = manageActivitySlice.actions;

// --- Export Thunks ---
export {
  thunkFetchActivityList as fetchActivityList,
  thunkFetchAllActivitiesForExport as fetchAllActivitiesForExport,
  thunkFetchActivityCategories as fetchActivityCategories,
  thunkFetchActivitySubCategories as fetchActivitySubCategories,
  thunkSaveActivity as saveActivity,
  thunkEditActivity as editActivity,
  thunkFetchActivityById as fetchActivityById,   // ✅ Added
};

export default manageActivitySlice.reducer;
