import { createAsyncThunk } from "@reduxjs/toolkit";
import productService from "../../services/manageProductService"; 
import { getCategories } from "../../services/categoryService";


/* -------------------------------------------
   Fetch paginated product list
------------------------------------------- */
export const getProductListThunk = createAsyncThunk(
  "product/fetchList",
  async (params = {}, { rejectWithValue }) => {
    try {
      // params can include: search, page, pageSize, sortField, sortOrder
      return await productService.fetchProductList(params);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

/* -------------------------------------------
   Fetch all products (Export)
------------------------------------------- */
export const getAllProductsThunk = createAsyncThunk(
  "product/fetchAll",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await productService.fetchAllProducts(params);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);


export const fetchCategoriesWithChildThunk = createAsyncThunk(
  "category/fetchWithChild",
  async (_, { rejectWithValue }) => {
    try {
      const data = await getCategories();
      return data;
    } catch (err) {
      // Return server error or default message
      return rejectWithValue(err.response?.data || "Failed to fetch categories");
    }
  }
);




// ✅ Thunk to save a new product
export const saveProductThunk = createAsyncThunk(
  "product/save",
  async (productData, { rejectWithValue }) => {
    try {
      const data = await productService.saveProduct(productData);
      return data;
    } catch (err) {
      // Return server error message or fallback
      return rejectWithValue(err.errorMessage || "Failed to save product");
    }
  }
);

// ✅ Thunk to edit an existing product
export const editProductThunk = createAsyncThunk(
  "product/edit",
  async (productData, { rejectWithValue }) => {
    try {
      const data = await productService.editProduct(productData);
      return data;
    } catch (err) {
      return rejectWithValue(err.errorMessage || "Failed to edit product");
    }
  }
);


export const fetchProductThunk = createAsyncThunk(
  "manageActivity/fetchActivityById",
  async (id, { rejectWithValue }) => {
    try {
      return await productService.fetchProduct(id);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);