import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchDepartmentUsers as apiFetchUsers,
  fetchAllDepartmentUsersForExport as apiExportUsers,
  fetchDistrictDemography as apiFetchDistricts,
  fetchOffice as apiFetchOffice,
  addDepartmentUser as apiAddUser,
  fetchStatusOptions as apiFetchStatusOptions,
  updateUserStatus as apiUpdateUserStatus,
} from "../../services/departmentService";

/** Fetch paginated users */
export const fetchDepartmentUsers = createAsyncThunk(
  "department/fetchDepartmentUsers",
  async (params, thunkAPI) => {
    try {
      return await apiFetchUsers(params);
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);

/** Export users */
export const fetchAllDepartmentUsersForExport = createAsyncThunk(
  "department/fetchAllUsersForExport",
  async (params, thunkAPI) => {
    try {
      return await apiExportUsers(params);
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);

/** District Dropdown */
export const fetchDistrictDemography = createAsyncThunk(
  "department/fetchDistrictDemography",
  async (params, thunkAPI) => {
    try {
      return await apiFetchDistricts(params);
    } catch (err) {
      return thunkAPI.rejectWithValue([]);
    }
  }
);



// Fetch offices based on selected district
export const fetchOfficeDemography = createAsyncThunk(
  "department/fetchOfficeDemography",
  async (districtId, thunkAPI) => {
    try {
      return await apiFetchOffice(districtId); // pass districtId to service
    } catch (err) {
      return thunkAPI.rejectWithValue([]);
    }
  }
);


/** Status Dropdown */
export const fetchStatusOptions = createAsyncThunk(
  "department/fetchStatusOptions",
  async () => {
    return apiFetchStatusOptions();
  }
);

/** Add Department User */
export const addDepartmentUser = createAsyncThunk(
  "department/addDepartmentUser",
  async (userData, thunkAPI) => {
    try {
      const response = await apiAddUser(userData);

      // HANDLE BACKEND ERROR RESPONSE
      if (response?.errorMessage) {
        return thunkAPI.rejectWithValue(response);
      }

      return response; // response contains successMessage / errorMessage
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);

/** Update Active/Inactive status */
export const updateUserActiveStatus = createAsyncThunk(
  "department/updateUserActiveStatus",
  async ({ status, username }, thunkAPI) => {
    try {
      const response = await apiUpdateUserStatus(status, username);
      return response; // contains successMessage / errorMessage / responseMap etc.
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);