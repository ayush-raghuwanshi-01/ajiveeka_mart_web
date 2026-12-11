import { createSlice } from "@reduxjs/toolkit";
import {
    getProductListThunk,
    getAllProductsThunk,
    fetchCategoriesWithChildThunk,
    saveProductThunk,
    fetchProductThunk,
    editProductThunk
} from "./manageProductThunk"; // adjust path if needed

const initialState = {
    list: [],
    totalRecords: 0,
    loading: false,
    error: null,

    allList: [],

    categoriesWithChild: [],
    categoriesWithChildLoading: false,
    categoriesWithChildError: null,

    // ✅ New state for save/edit actions
    saveLoading: false,
    saveError: null,
    saveSuccessMessage: null,

    editLoading: false,
    editError: null,
    editSuccessMessage: null,

    productDetail: null,
    productDetailLoading: false,
    productDetailError: null,
};

const productSlice = createSlice({
    name: "manageProduct",
    initialState,

    reducers: {
        clearError(state) {
            state.error = null;
        },
        resetProductState(state) {
            state.list = [];
            state.totalRecords = 0;
            state.allList = [];
            state.error = null;

            state.saveLoading = false;
            state.saveError = null;
            state.saveSuccessMessage = null;

            state.editLoading = false;
            state.editError = null;
            state.editSuccessMessage = null;
        },
    },

    extraReducers: (builder) => {
        builder
            // Fetch Paginated Product List
            .addCase(getProductListThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getProductListThunk.fulfilled, (state, action) => {
                state.loading = false;
                state.list = action.payload?.data || [];
                state.totalRecords = action.payload?.totalRecords || 0;
            })
            .addCase(getProductListThunk.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Failed to fetch products";
            })

            // Fetch All Products (Export)
            .addCase(getAllProductsThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getAllProductsThunk.fulfilled, (state, action) => {
                state.loading = false;
                state.allList = action.payload || [];
            })
            .addCase(getAllProductsThunk.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Failed to fetch all products";
            })

            // Fetch Categories With Child
            .addCase(fetchCategoriesWithChildThunk.pending, (state) => {
                state.categoriesWithChildLoading = true;
                state.categoriesWithChildError = null;
            })
            .addCase(fetchCategoriesWithChildThunk.fulfilled, (state, action) => {
                state.categoriesWithChildLoading = false;
                state.categoriesWithChild = action.payload || [];
            })
            .addCase(fetchCategoriesWithChildThunk.rejected, (state, action) => {
                state.categoriesWithChildLoading = false;
                state.categoriesWithChildError = action.payload || "Failed to fetch categories with child";
            })

            // ✅ Save Product
            .addCase(saveProductThunk.pending, (state) => {
                state.saveLoading = true;
                state.saveError = null;
                state.saveSuccessMessage = null;
            })
            .addCase(saveProductThunk.fulfilled, (state, action) => {
                state.saveLoading = false;
                state.saveSuccessMessage = action.payload?.successMessage || "Product saved successfully!";
            })
            .addCase(saveProductThunk.rejected, (state, action) => {
                state.saveLoading = false;
                state.saveError = action.payload || "Failed to save product";
            })

            // ✅ Edit Product
            .addCase(editProductThunk.pending, (state) => {
                state.editLoading = true;
                state.editError = null;
                state.editSuccessMessage = null;
            })
            .addCase(editProductThunk.fulfilled, (state, action) => {
                state.editLoading = false;
                state.editSuccessMessage = action.payload?.successMessage || "Product edited successfully!";
            })
            .addCase(editProductThunk.rejected, (state, action) => {
                state.editLoading = false;
                state.editError = action.payload || "Failed to edit product";
            }).addCase(fetchProductThunk.pending, (state) => {
                state.productDetailLoading = true;
                state.productDetailError = null;
            })
            .addCase(fetchProductThunk.fulfilled, (state, action) => {
                state.productDetailLoading = false;
                state.productDetail = action.payload || null;
            })
            .addCase(fetchProductThunk.rejected, (state, action) => {
                state.productDetailLoading = false;
                state.productDetailError =
                    action.payload || "Failed to fetch product details";
            });
    },
});

// Reducer Actions
export const { clearError, resetProductState } = productSlice.actions;

// Export Thunks (for dispatch in components)
export {
    getProductListThunk as fetchProducts,
    getAllProductsThunk as fetchAllProducts,
    fetchCategoriesWithChildThunk as fetchCategoriesWithChild,
    saveProductThunk as saveProduct,
    editProductThunk as  editProduct,
    fetchProductThunk as fetchProduct,
};

// Selectors
export const selectManageProductState = (state) => state.manageProduct;
export const selectProductList = (state) => state.manageProduct.list;
export const selectTotalRecords = (state) => state.manageProduct.totalRecords;
export const selectLoading = (state) => state.manageProduct.loading;
export const selectError = (state) => state.manageProduct.error;
export const selectAllProductList = (state) => state.manageProduct.allList;

// New selectors for categories with child
export const selectCategoriesWithChild = (state) => state.manageProduct.categoriesWithChild;
export const selectCategoriesWithChildLoading = (state) =>
    state.manageProduct.categoriesWithChildLoading;
export const selectCategoriesWithChildError = (state) =>
    state.manageProduct.categoriesWithChildError;

// ✅ New selectors for save/edit product
export const selectSaveLoading = (state) => state.manageProduct.saveLoading;
export const selectSaveError = (state) => state.manageProduct.saveError;
export const selectSaveSuccessMessage = (state) => state.manageProduct.saveSuccessMessage;

export const selectEditLoading = (state) => state.manageProduct.editLoading;
export const selectEditError = (state) => state.manageProduct.editError;
export const selectEditSuccessMessage = (state) => state.manageProduct.editSuccessMessage;

export const selectProductDetail = (state) =>state.manageProduct.productDetail;
export const selectProductDetailLoading = (state) =>state.manageProduct.productDetailLoading;
export const selectProductDetailError = (state) =>state.manageProduct.productDetailError;

export default productSlice.reducer;
