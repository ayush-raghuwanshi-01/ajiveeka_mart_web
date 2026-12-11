import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchPurchaseProductList as apiFetchPurchaseList,
  fetchPurchaseProductListFull as apiFetchPurchaseListFull,
} from "../../services/PurchaseRequestService";

/** Fetch paginated purchase product requests */
export const fetchPurchaseProductList = createAsyncThunk(
  "purchase/fetchPurchaseRequests",
  async (params, thunkAPI) => {
    try {
      return await apiFetchPurchaseList(params);
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);

/** Fetch all purchase product requests for export */
export const fetchAllPurchaseRequestsForExport = createAsyncThunk(
  "purchase/fetchAllPurchaseRequestsForExport",
  async (params, thunkAPI) => {
    try {
      return await apiFetchPurchaseListFull(params);
    } catch (err) {
      return thunkAPI.rejectWithValue(err);
    }
  }
);
