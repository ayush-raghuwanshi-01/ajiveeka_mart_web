import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "./cartSlice";
import orderReducer from "./orderSlice";
import buyersReducer from "../features/buyers/buyersSlice";
import departmentReducer from "../features/department/departmentSlice";
import purchaseRequestReducer from "../features/purchaseRequest/purchaseRequestSlice";
import activityListReducer from "../features/ActivityList/ActivityListSlice";
import manageActivityReducer from "../features/ManageActivity/ManageActivitySlice";
import activityCategoryReducer from "../features/ManageActivityCategory/ManageActivityCategorySlice";
import manageCategoryReducer from "../features/manageCategory/manageCategorySlice";
import manageProductReducer from "../features/manageProduct/manageProductSlice";

export const store = configureStore({
  reducer: {
    cart: cartReducer,
    order: orderReducer, // 👈 match this key with your slice name
    buyers: buyersReducer, 
    department: departmentReducer,
     purchaseRequest: purchaseRequestReducer,
     activityList:activityListReducer,
     manageActivity: manageActivityReducer,
     manageActivityCategory: activityCategoryReducer,
     manageCategory:manageCategoryReducer,
     manageProduct:manageProductReducer,
  },
});
