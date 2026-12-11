import { createSlice } from "@reduxjs/toolkit";
import {
  fetchDepartmentUsers,
  fetchAllDepartmentUsersForExport,
  fetchDistrictDemography,
  fetchOfficeDemography,
  fetchStatusOptions,
  addDepartmentUser, 
  updateUserActiveStatus,
} from "./departmentThunks";

const initialState = {
  data: [],
  totalRecords: 0,
  loading: false,
  error: null,
  exportData: [],
  districts: [],
  offices: [],
  statusOptions: [],

  // --- Add User State ---
  addUserLoading: false,
  addUserSuccessMessage: "",
  addUserErrorMessage: "",
};

const departmentSlice = createSlice({
  name: "department",
  initialState,
  reducers: {
    // Optionally, reset add user messages
    resetAddUserState: (state) => {
      state.addUserLoading = false;
      state.addUserSuccessMessage = "";
      state.addUserErrorMessage = "";
    },
     clearOffices: (state) => {
    state.offices = [];
  }
  },
  extraReducers: (builder) => {
    builder
      // --- PAGINATED USERS ---
      .addCase(fetchDepartmentUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDepartmentUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload.data;
        state.totalRecords = action.payload.totalRecords;
      })
      .addCase(fetchDepartmentUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load users";
      })

      // --- EXPORT USERS ---
      .addCase(fetchAllDepartmentUsersForExport.fulfilled, (state, action) => {
        state.exportData = action.payload;
      })

      // --- DISTRICT DROPDOWN ---
      .addCase(fetchDistrictDemography.fulfilled, (state, action) => {
        state.districts = (action.payload || []).map((d) => ({
          label: d.demoGraphyNameEnglish,
          value: d.demoGraphyId,
        }));
      })

      // --- OFFICE DROPDOWN ---
      .addCase(fetchOfficeDemography.fulfilled, (state, action) => {
        state.offices = (action.payload || []).map((o) => ({
          label: o.officeNameEng,
          value: o.officeId,
        }));
      })

      // --- STATUS DROPDOWN ---
      .addCase(fetchStatusOptions.fulfilled, (state, action) => {
        state.statusOptions = action.payload || [];
      })

      // --- ADD DEPARTMENT USER ---
      .addCase(addDepartmentUser.pending, (state) => {
        state.addUserLoading = true;
        state.addUserSuccessMessage = "";
        state.addUserErrorMessage = "";
      })
      .addCase(addDepartmentUser.fulfilled, (state, action) => {
        state.addUserLoading = false;
        state.addUserSuccessMessage = action.payload?.successMessage || "User added successfully!";
        state.addUserErrorMessage = action.payload?.errorMessage || "";
      })
      .addCase(addDepartmentUser.rejected, (state, action) => {
        state.addUserLoading = false;
        state.addUserSuccessMessage = "";
        state.addUserErrorMessage = action.payload || "Failed to add user";
      })
      // --- Update User Status ---
      .addCase(updateUserActiveStatus.pending, (state) => {
        state.updateStatusLoading = true;
        state.updateStatusSuccessMessage = "";
        state.updateStatusErrorMessage = "";
      })
      .addCase(updateUserActiveStatus.fulfilled, (state, action) => {
        state.updateStatusLoading = false;
        state.updateStatusSuccessMessage = action.payload?.successMessage || "User status updated successfully!";
        state.updateStatusErrorMessage = action.payload?.errorMessage || "";
      })
      .addCase(updateUserActiveStatus.rejected, (state, action) => {
        state.updateStatusLoading = false;
        state.updateStatusSuccessMessage = "";
        state.updateStatusErrorMessage = action.payload || "Failed to update user status";
      })
  },
});

// Selectors
export const selectDepartmentUsers = (state) => state.department.data;
export const selectTotalRecords = (state) => state.department.totalRecords;
export const selectLoading = (state) => state.department.loading;
export const selectError = (state) => state.department.error;
export const selectDistrictsList = (state) => state.department.districts;
export const selectOfficesList = (state) => state.department.offices;

export const selectAddUserLoading = (state) => state.department.addUserLoading;
export const selectAddUserSuccessMessage = (state) => state.department.addUserSuccessMessage;
export const selectAddUserErrorMessage = (state) => state.department.addUserErrorMessage;

export const selectUpdateStatusLoading = (state) => state.department.updateStatusLoading;
export const selectUpdateStatusSuccessMessage = (state) => state.department.updateStatusSuccessMessage;
export const selectUpdateStatusErrorMessage = (state) => state.department.updateStatusErrorMessage;


export const { resetAddUserState , resetUpdateStatusState,clearOffices } = departmentSlice.actions;

export default departmentSlice.reducer;



export {
  fetchDepartmentUsers,
  fetchAllDepartmentUsersForExport,
  fetchDistrictDemography,
  fetchOfficeDemography,
  fetchStatusOptions,
  addDepartmentUser, 
  updateUserActiveStatus,
};
