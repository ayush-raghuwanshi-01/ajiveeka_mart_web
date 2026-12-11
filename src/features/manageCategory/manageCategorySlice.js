import { createSlice } from "@reduxjs/toolkit";
import {
  getCategoryListThunk as thunkFetchCategories,
  getAllCategoriesThunk as thunkFetchAllCategories,
  saveCategoryThunk as thunkSaveCategory,
  updateCategoryThunk as thunkUpdateCategory,
  getCategoryTypeOptionsThunk as thunkFetchCategoryTypes, 
  fetchParentCategoriesThunk 
} from "./manageCategoryThunk";

const initialState = {
  list: [],
  totalRecords: 0,
  loading: false,
  error: null,

  allList: [],

  saveLoading: false,
  saveSuccessMessage: "",
  saveErrorMessage: "",

  updateLoading: false,
  updateSuccessMessage: "",
  updateErrorMessage: "",

  categoryTypes: [], // For Parent / Child dropdown
  categoryTypesLoading: false,
  categoryTypesError: null,

    parentCategories: [], // <-- new state for parent categories
  parentCategoriesLoading: false,
  parentCategoriesError: null,
};

const categorySlice = createSlice({
  name: "manageCategory",
  initialState,

  reducers: {
    clearError(state) {
      state.error = null;
    },

    resetSaveCategoryState(state) {
      state.saveLoading = false;
      state.saveSuccessMessage = "";
      state.saveErrorMessage = "";
    },

    resetUpdateCategoryState(state) {
      state.updateLoading = false;
      state.updateSuccessMessage = "";
      state.updateErrorMessage = "";
    },
  },

  extraReducers: (builder) => {
    builder
      // Fetch Paginated Category List
      .addCase(thunkFetchCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(thunkFetchCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload?.data || [];
        state.totalRecords = action.payload?.totalRecords || 0;
      })
      .addCase(thunkFetchCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch categories";
      })

      // Fetch All Categories
      .addCase(thunkFetchAllCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(thunkFetchAllCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.allList = action.payload || [];
      })
      .addCase(thunkFetchAllCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch all categories";
      })

      // Fetch Category Types (Parent / Child)
      .addCase(thunkFetchCategoryTypes.pending, (state) => {
        state.categoryTypesLoading = true;
        state.categoryTypesError = null;
      })
      .addCase(thunkFetchCategoryTypes.fulfilled, (state, action) => {
        state.categoryTypesLoading = false;
        state.categoryTypes = action.payload || [];
      })
      .addCase(thunkFetchCategoryTypes.rejected, (state, action) => {
        state.categoryTypesLoading = false;
        state.categoryTypesError = action.payload || "Failed to fetch category types";
      })

      // Save Category
      .addCase(thunkSaveCategory.pending, (state) => {
        state.saveLoading = true;
        state.saveSuccessMessage = "";
        state.saveErrorMessage = "";
      })
      .addCase(thunkSaveCategory.fulfilled, (state, action) => {
        state.saveLoading = false;
        state.saveSuccessMessage =
          action.payload?.successMessage || "Category saved successfully";
      })
      .addCase(thunkSaveCategory.rejected, (state, action) => {
        state.saveLoading = false;
        state.saveErrorMessage = action.payload || "Failed to save category";
      })

      // Update Category
      .addCase(thunkUpdateCategory.pending, (state) => {
        state.updateLoading = true;
        state.updateSuccessMessage = "";
        state.updateErrorMessage = "";
      })
      .addCase(thunkUpdateCategory.fulfilled, (state, action) => {
        state.updateLoading = false;
        state.updateSuccessMessage =
          action.payload?.successMessage || "Category updated successfully";
      })
      .addCase(thunkUpdateCategory.rejected, (state, action) => {
        state.updateLoading = false;
        state.updateErrorMessage = action.payload || "Failed to update category";
      }) .addCase(fetchParentCategoriesThunk.pending, (state) => {
        state.parentCategoriesLoading = true;
        state.parentCategoriesError = null;
      })
      .addCase(fetchParentCategoriesThunk.fulfilled, (state, action) => {
        state.parentCategoriesLoading = false;
        state.parentCategories = action.payload || [];
      })
      .addCase(fetchParentCategoriesThunk.rejected, (state, action) => {
        state.parentCategoriesLoading = false;
        state.parentCategoriesError = action.payload || "Failed to fetch parent categories";
      });
  },
});

// Reducer Actions
export const {
  clearError,
  resetSaveCategoryState,
  resetUpdateCategoryState,
} = categorySlice.actions;

// Export Thunks
export {
  thunkFetchCategories as fetchCategories,
  thunkFetchAllCategories as fetchAllCategories,
  thunkFetchCategoryTypes as fetchCategoryTypes, 
  thunkSaveCategory as saveCategory,
  thunkUpdateCategory as updateCategory,
  fetchParentCategoriesThunk as fetchParentCategories, 
};

// Selectors
export const selectManageCategoryState = (state) => state.manageCategory;

export const selectCategoryList = (state) => state.manageCategory.list;
export const selectTotalRecords = (state) => state.manageCategory.totalRecords;
export const selectLoading = (state) => state.manageCategory.loading;
export const selectError = (state) => state.manageCategory.error;

export const selectAllCategoryList = (state) => state.manageCategory.allList;

export const selectCategoryTypes = (state) => state.manageCategory.categoryTypes;
export const selectCategoryTypesLoading = (state) =>
  state.manageCategory.categoryTypesLoading;
export const selectCategoryTypesError = (state) =>
  state.manageCategory.categoryTypesError;

export const selectSaveLoading = (state) => state.manageCategory.saveLoading;
export const selectSaveSuccessMessage = (state) =>
  state.manageCategory.saveSuccessMessage;
export const selectSaveErrorMessage = (state) =>
  state.manageCategory.saveErrorMessage;

export const selectUpdateLoading = (state) => state.manageCategory.updateLoading;
export const selectUpdateSuccessMessage = (state) =>
  state.manageCategory.updateSuccessMessage;
export const selectUpdateErrorMessage = (state) =>
  state.manageCategory.updateErrorMessage;


export const selectParentCategories = (state) => state.manageCategory.parentCategories;
export const selectParentCategoriesLoading = (state) =>
  state.manageCategory.parentCategoriesLoading;
export const selectParentCategoriesError = (state) =>
  state.manageCategory.parentCategoriesError;

export default categorySlice.reducer;
