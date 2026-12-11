import { createSlice } from "@reduxjs/toolkit";

// Load from localStorage when Redux starts
const savedOrders = JSON.parse(localStorage.getItem("orders")) || [];

const initialState = {
  orders: savedOrders,
  currentOrder: null
};

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {
    // 1. NEW REDUCER: To save the order data coming from the API (before payment)
    setCurrentOrder: (state, action) => {
      // action.payload will be the order JSON (orderRes.data)
      state.currentOrder = action.payload;
    },

    // 2. NEW REDUCER: To clear the active order once payment is done or cancelled
    clearCurrentOrder: (state) => {
      state.currentOrder = null;
    },

    addOrder: (state, action) => {
      const newOrder = {
        id: Date.now(),
        ...action.payload,
        status: "Pending",
        date: new Date().toLocaleString(),
      };
      state.orders.push(newOrder);

      // Save to localStorage
      localStorage.setItem("orders", JSON.stringify(state.orders));
    },

    updateOrderStatus: (state, action) => {
      const { id, status } = action.payload;
      const order = state.orders.find((o) => o.id === id);
      if (order) order.status = status;

      // Save updated list
      localStorage.setItem("orders", JSON.stringify(state.orders));
    },

    // NEW REDUCER: To wipe out the entire order history and current order
    wipeOrderHistory: (state) => {
      state.orders = []; // Redux state se history saaf
      state.currentOrder = null; // Current order saaf

      // Local Storage se history saaf
      localStorage.removeItem("orders"); 
    },
  },
});


export const { addOrder, updateOrderStatus, setCurrentOrder, clearCurrentOrder, wipeOrderHistory } = orderSlice.actions;

// New selector to retrieve the active order object for CheckoutDetails
export const selectCurrentOrder = (state) => state.order.currentOrder;

export default orderSlice.reducer;
