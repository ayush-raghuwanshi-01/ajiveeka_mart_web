// src/store/buyersSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import buyersService from "../../services/BuyersListService";

/**
 * Async thunk to fetch paginated buyers
 * Accepts page, pageSize, search, sortField, sortOrder
 * Filters can be handled client-side if needed
 */
export const fetchBuyers = createAsyncThunk(
  "buyers/fetchBuyers",
  async ({ page = 1, pageSize = 10, search = "", sortField = "name", sortOrder = "asc" }) => {
    try {
      const response = await buyersService.fetchBuyersList({
        page,
        pageSize,
        search,
        sortField,
        sortOrder,
      });
      return response; 
    } catch (error) {
      throw error; 
    }
  }
);

const buyersSlice = createSlice({
  name: "buyers",
  initialState: {
    list: [],
    total: 0,
    status: "idle", // idle | loading | succeeded | failed
    error: null,
  },
  reducers: {
    // Optionally, you can store filters, sortField, sortOrder in Redux
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBuyers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchBuyers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.list = action.payload.data;
        state.total = action.payload.totalRecords;
      })
      .addCase(fetchBuyers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message || "Failed to fetch buyers";
      });
  },
});

export default buyersSlice.reducer;
