// 

import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchMemberActivityListPaginated,
  fetchMemberActivityListFull,
} from "../../services/activityListService";

/** Fetch paginated member activity list */
export const fetchMemberActivityList = createAsyncThunk(
  "activity/fetchMemberActivityList",
  async (params, thunkAPI) => {
    try {
      return await fetchMemberActivityListPaginated(params);
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);

/** Fetch full member activity list (Export) */
export const fetchAllMemberActivityForExport = createAsyncThunk(
  "activity/fetchAllMemberActivityForExport",
  async (params, thunkAPI) => {
    try {
      return await fetchMemberActivityListFull(params);
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);
