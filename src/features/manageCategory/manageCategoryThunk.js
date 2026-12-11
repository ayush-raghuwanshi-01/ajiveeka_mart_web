import { createAsyncThunk } from "@reduxjs/toolkit";
import categoryService from "../../services/manageCategoryService";

/* -------------------------------------------
   Fetch paginated category list
------------------------------------------- */
export const getCategoryListThunk = createAsyncThunk(
  "category/fetchList",
  async (params = {}, { rejectWithValue }) => {
    try {
      // params can include: search, page, pageSize, sortField, sortOrder, parentId (parent/child)
      return await categoryService.fetchCategoryList(params);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/* -------------------------------------------
   Fetch all categories (Export)
------------------------------------------- */
export const getAllCategoriesThunk = createAsyncThunk(
  "category/fetchAll",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await categoryService.fetchAllCategoriesForExport(params);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/* -------------------------------------------
   Fetch category type options (Parent / Child)
------------------------------------------- */
export const getCategoryTypeOptionsThunk = createAsyncThunk(
  "category/fetchTypeOptions",
  async (_, { rejectWithValue }) => {
    try {
      return categoryService.fetchCategoryTypeOptions();
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/* -------------------------------------------
   Fetch status options (Active / Inactive)
------------------------------------------- */
export const getStatusOptionsThunk = createAsyncThunk(
  "category/fetchStatusOptions",
  async (_, { rejectWithValue }) => {
    try {
      return categoryService.fetchStatusOptions();
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/* -------------------------------------------
 parent dropdown
------------------------------------------- */

export const fetchParentCategoriesThunk = createAsyncThunk(
  "category/fetchParentCategories",
  async (_, { rejectWithValue }) => {
     try {
      const data = await categoryService.fetchParentCategories();
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to fetch categories");
    }
  }
);

export const saveCategoryThunk = createAsyncThunk(
  "category/save",
  async (formData, { rejectWithValue }) => {

  for (let [key, value] of formData.entries()) {
  console.log(key, value);
}

    try {
      return await categoryService.saveCategory(formData);
      console.log('thunk end')
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

export const updateCategoryThunk = createAsyncThunk(
  "category/update",
  async (formData, { rejectWithValue }) => {

     for (let [key, value] of formData.entries()) {
     console.log(key, value);
}
    try {
      return await categoryService.editCategory(formData);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

