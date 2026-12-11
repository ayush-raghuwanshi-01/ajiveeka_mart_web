import { createSlice } from "@reduxjs/toolkit";
import {
  getActivityCategoryListThunk as thunkFetchActivityCategoryList,
  getAllActivityCategoriesThunk as thunkFetchAllActivityCategories,
  saveActivityCategoryThunk as thunkSaveActivityCategory,
  getActivityCategoryByIdThunk as thunkFetchActivityCategoryById,
  getParentActivityCategoriesThunk as thunkFetchParentActivityCategories,
  updateActivityCategoryThunk as thunkUpdateActivityCategory,
} from "./ManageActivityCategoryThunk";

const initialState = {
  list: [],
  totalRecords: 0,
  loading: false,
  error: null,

  allCategories: [],
  parentCategories: [],

  saveLoading: false,
  saveSuccessMessage: "",
  saveErrorMessage: "",

  updateLoading: false,
  updateSuccessMessage: "",
  updateErrorMessage: "",

  selectedCategory: null,
  selectedCategoryLoading: false,
};

const manageActivityCategorySlice = createSlice({
  name: "manageActivityCategory",
  initialState,
  reducers: {
    resetSaveCategoryState: (state) => {
      state.saveLoading = false;
      state.saveSuccessMessage = "";
      state.saveErrorMessage = "";
    },
    clearSelectedCategory: (state) => {
      state.selectedCategory = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // -----------------------------------------------------
      // 📌 Fetch paginated list
      // -----------------------------------------------------
      .addCase(thunkFetchActivityCategoryList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(thunkFetchActivityCategoryList.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data;
        state.totalRecords = action.payload.totalRecords;
      })
      .addCase(thunkFetchActivityCategoryList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load activity categories";
      })

      // -----------------------------------------------------
      // 📌 Fetch all categories
      // -----------------------------------------------------
      .addCase(thunkFetchAllActivityCategories.fulfilled, (state, action) => {
        state.allCategories = action.payload || [];
      })
      .addCase(thunkFetchAllActivityCategories.rejected, (state, action) => {
        state.error = action.payload;
      })

      // -----------------------------------------------------
      // 📌 Save category
      // -----------------------------------------------------
      .addCase(thunkSaveActivityCategory.pending, (state) => {
        state.saveLoading = true;
        state.saveSuccessMessage = "";
        state.saveErrorMessage = "";
      })
      .addCase(thunkSaveActivityCategory.fulfilled, (state, action) => {
        state.saveLoading = false;
        state.saveSuccessMessage =
          action.payload?.successMessage || "Category saved successfully";
      })
      .addCase(thunkSaveActivityCategory.rejected, (state, action) => {
        state.saveLoading = false;
        state.saveErrorMessage = action.payload || "Failed to save category";
      })

      // -----------------------------------------------------
      // 📌 Fetch single category by ID
      // -----------------------------------------------------
      .addCase(thunkFetchActivityCategoryById.pending, (state) => {
        state.selectedCategoryLoading = true;
        state.selectedCategory = null;
      })
      .addCase(thunkFetchActivityCategoryById.fulfilled, (state, action) => {
        state.selectedCategoryLoading = false;
        state.selectedCategory = action.payload || null;
      })
      .addCase(thunkFetchActivityCategoryById.rejected, (state) => {
        state.selectedCategoryLoading = false;
        state.selectedCategory = null;
      })

      // -----------------------------------------------------
      // 📌 Fetch parent categories
      // -----------------------------------------------------
      .addCase(thunkFetchParentActivityCategories.fulfilled, (state, action) => {
        state.parentCategories = action.payload || [];
      })
      .addCase(thunkFetchParentActivityCategories.rejected, (state, action) => {
        state.error = action.payload;
      })

      // -----------------------------------------------------
      // 📌 Update category
      // -----------------------------------------------------
      .addCase(thunkUpdateActivityCategory.pending, (state) => {
        state.updateLoading = true;
        state.updateSuccessMessage = "";
        state.updateErrorMessage = "";
      })
      .addCase(thunkUpdateActivityCategory.fulfilled, (state, action) => {
        state.updateLoading = false;
        state.updateSuccessMessage =
          action.payload?.successMessage || "Category updated successfully";
      })
      .addCase(thunkUpdateActivityCategory.rejected, (state, action) => {
        state.updateLoading = false;
        state.updateErrorMessage = action.payload || "Failed to update category";
      });
  },
});

// --- Selectors ---
export const selectManageActivityCategoryState = (state) =>
  state.manageActivityCategory;
export const selectActivityCategoryList = (state) =>
  state.manageActivityCategory.list;
export const selectTotalRecords = (state) =>
  state.manageActivityCategory.totalRecords;
export const selectLoading = (state) => state.manageActivityCategory.loading;
export const selectError = (state) => state.manageActivityCategory.error;

export const selectAllCategories = (state) =>
  state.manageActivityCategory.allCategories;
export const selectParentCategories = (state) =>
  state.manageActivityCategory.parentCategories;

export const selectSaveLoading = (state) =>
  state.manageActivityCategory.saveLoading;
export const selectSaveSuccessMessage = (state) =>
  state.manageActivityCategory.saveSuccessMessage;
export const selectSaveErrorMessage = (state) =>
  state.manageActivityCategory.saveErrorMessage;

export const selectSelectedCategory = (state) =>
  state.manageActivityCategory.selectedCategory;
export const selectSelectedCategoryLoading = (state) =>
  state.manageActivityCategory.selectedCategoryLoading;

// --- Reducer Actions ---
export const { resetSaveCategoryState, clearSelectedCategory } =
  manageActivityCategorySlice.actions;

// --- Export Thunks ---
export {
  thunkFetchActivityCategoryList as fetchActivityCategoryList,
  thunkFetchAllActivityCategories as fetchAllActivityCategories,
  thunkSaveActivityCategory as saveActivityCategory,
  thunkFetchActivityCategoryById as fetchActivityCategoryById,
  thunkFetchParentActivityCategories as fetchParentActivityCategories,
  thunkUpdateActivityCategory as updateActivityCategory,
};

export default manageActivityCategorySlice.reducer;
