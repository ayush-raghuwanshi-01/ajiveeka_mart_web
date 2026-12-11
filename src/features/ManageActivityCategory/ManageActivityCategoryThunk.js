import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchActivityCategoryList,
  fetchAllActivityCategories,
  saveActivityCategory,
  fetchActivityCategoryById,
  fetchParentActivityCategories,
   updateActivityCategory,
} from "../../services/manageActivityCategoryService";

// Fetch paginated list
export const getActivityCategoryListThunk = createAsyncThunk(
  "activityCategory/fetchList",
  async (options, { rejectWithValue }) => {
    try {
      return await fetchActivityCategoryList(options);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// Fetch all (export)
export const getAllActivityCategoriesThunk = createAsyncThunk(
  "activityCategory/fetchAll",
  async (options, { rejectWithValue }) => {
    try {
      return await fetchAllActivityCategories(options);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// Save category
export const saveActivityCategoryThunk = createAsyncThunk(
  "activityCategory/save",
  async (payload, { rejectWithValue }) => {
    try {
      return await saveActivityCategory(payload);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// Fetch category by ID (for edit)
export const getActivityCategoryByIdThunk = createAsyncThunk(
  "activityCategory/fetchById",
  async (id, { rejectWithValue }) => {
    alert(id);
    try {
      return await fetchActivityCategoryById(id);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// Fetch parent categories
export const getParentActivityCategoriesThunk = createAsyncThunk(
  "activityCategory/fetchParents",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchParentActivityCategories();
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);
export const updateActivityCategoryThunk = createAsyncThunk(
  "activityCategory/update",
  async (payload, { rejectWithValue }) => {
    try {
      return await updateActivityCategory(payload);   // calls your FormData service
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);
