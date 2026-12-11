import { createAsyncThunk } from "@reduxjs/toolkit";
import activityService from "../../services/manageActivityService";

/** Fetch paginated activity list */
export const fetchActivityList = createAsyncThunk(
  "manageActivity/fetchActivityList",
  async (params, { rejectWithValue }) => {
    try {
      return await activityService.fetchActivityList(params);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/** Fetch all activities for export */
export const fetchAllActivitiesForExport = createAsyncThunk(
  "manageActivity/fetchAllActivitiesForExport",
  async (params, { rejectWithValue }) => {
    try {
      return await activityService.fetchAllActivitiesForExport(params);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/** Fetch categories */
export const fetchActivityCategories = createAsyncThunk(
  "manageActivity/fetchActivityCategories",
  async (_, { rejectWithValue }) => {
    try {
      return await activityService.fetchActivityCategories();
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/** Fetch subcategories */
export const fetchActivitySubCategories = createAsyncThunk(
  "manageActivity/fetchActivitySubCategories",
  async (categoryId, { rejectWithValue }) => {
    try {
      return await activityService.fetchActivitySubCategories(categoryId);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/** Save activity */
export const saveActivity = createAsyncThunk(
  "manageActivity/saveActivity",
  async (activityData, { rejectWithValue }) => {
    try {
      return await activityService.saveActivity(activityData);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/** Edit activity */
export const editActivity = createAsyncThunk(
  "manageActivity/editActivity",
  async (activityData, { rejectWithValue }) => {
    try {
      return await activityService.editActivity(activityData);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);


/** Fetch activity by ID */
export const fetchActivityById = createAsyncThunk(
  "manageActivity/fetchActivityById",
  async (id, { rejectWithValue }) => {
    try {
      return await activityService.fetchActivityById(id);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);
