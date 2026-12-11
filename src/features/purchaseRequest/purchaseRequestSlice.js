import { createSlice } from "@reduxjs/toolkit";
import {
  fetchPurchaseProductList,
  fetchAllPurchaseRequestsForExport,
} from "./purchaseRequestThunks";

const initialState = {
  data: [],
  totalRecords: 0,
  loading: false,
  error: null,
  exportData: [],
};

const purchaseRequestSlice = createSlice({
  name: "purchase",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // --- Paginated Fetch ---
      .addCase(fetchPurchaseProductList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPurchaseProductList.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload.data;
        state.totalRecords = action.payload.totalRecords;
      })
      .addCase(fetchPurchaseProductList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load purchase requests";
      })

      // --- Export All ---
      .addCase(fetchAllPurchaseRequestsForExport.fulfilled, (state, action) => {
        state.exportData = action.payload;
      });
  },
});

/* ----------------- SELECTORS ----------------- */
export const selectPurchaseRequestData = (state) => state.purchase.data;
export const selectPurchaseRequestTotal = (state) => state.purchase.totalRecords;
export const selectPurchaseRequestLoading = (state) => state.purchase.loading;
export const selectPurchaseRequestError = (state) => state.purchase.error;
export const selectPurchaseExportData = (state) => state.purchase.exportData;

export default purchaseRequestSlice.reducer;

/* Re-export Thunks */
export {
  fetchPurchaseProductList,
  fetchAllPurchaseRequestsForExport,
};
