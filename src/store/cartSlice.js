//  UPDATED: import createAsyncThunk
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../services/api";

//  NEW: API base URL
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

// 🔹 Safe parse from localStorage
const loadCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("cart"));
    console.log("Saved cart: " + saved);
    if (saved && Array.isArray(saved.items)) {
      return saved;
    }
  } catch (err) {
    console.error("Failed to parse saved cart:", err);
  }
  return { items: [], totalAmount: 0 };
};

const initialState = loadCart();

const calculateTotal = (items) =>
  items.reduce(
    (total, item) => total + (item.price || 0) * (item.quantity || 1),
    0
  );

const saveCart = (state) => {
  localStorage.setItem("cart", JSON.stringify(state));
};

//  NEW: Fetch backend cart only when user is logged in
export const fetchCartFromBackend = createAsyncThunk(
  "cart/fetchBackend",
  async (_, thunkAPI) => {
    try {
      const response = await api.get(`${API_BASE_URL}/mpmart/cart`, {
        // withCredentials: true,
      });
      console.log("fetchCartFromBackend: ", response.data);
      return response.data; // expects list<CartEntity>
    } catch (err) {
      console.error("Backend cart fetch failed:", err);
      return thunkAPI.rejectWithValue("Backend error");
    }
  }
);
export const deleteCartFromBackend = createAsyncThunk(
  "cart/deleteBackend",
  async (_, thunkAPI) => {
    try {
      const response = await api.delete(`${API_BASE_URL}/mpmart/cart/clear`, {
        // withCredentials: true,
      });
      const { normalizeMutationResponse } = await import("../utils/apiResponse");
      const result = normalizeMutationResponse(response.data);
      if (!result.ok) {
        return thunkAPI.rejectWithValue(result.message || "Backend error");
      }
      return result;
    } catch (err) {
      console.error("Backend cart delete failed:", err);
      return thunkAPI.rejectWithValue("Backend error");
    }
  }
);
const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    //  NEW – used when backend returns cart items
    setCartFromBackend: (state, action) => {
      state.items = action.payload || [];
      state.totalAmount = calculateTotal(state.items);
      saveCart(state);
    },

  addToCart: (state, action) => {
  const item = action.payload;

  const primaryId = item.productVariantId || item.inventoryId;

  const existing = state.items.find((i) => i.id === primaryId);
console.log("state.items::",item)
  if (existing) {
    existing.quantity += 1;
  } else {
    state.items.push({
      id: primaryId,
      name: item.productName,
      price: item.unitPrice || item.price || 0,
      image: item.imageUrl || item.image || "",
      category: item.category || "",
      quantity: 1,
      cartId: item.id,

      // ✅ GST fields from DB (NO calculation)
      cgst: item.cgst || 0,
      sgst: item.sgst || 0,
      igst: item.igst || 0,
      gstCgstAmount: item.gstCgstAmount || 0,
      gstSgstAmount: item.gstSgstAmount || 0,
      gstIgstAmount: item.gstIgstAmount || 0,
      gstTotalAmount: item.gstTotalAmount || 0,
    });
  }

  state.totalAmount = calculateTotal(state.items);
  saveCart(state);
},


    removeFromCart: (state, action) => {
      // ⭐ CHANGE - remove via productVariantId
      state.items = state.items.filter((i) => i.id !== action.payload);
      state.totalAmount = calculateTotal(state.items);
      saveCart(state);
    },

    updateQuantity: (state, action) => {
      const { id, quantity } = action.payload;
      console.log("updateQuantity::", action.payload)
      const item = state.items.find((i) => i.id === id);
      if (item) item.quantity = Math.max(1, quantity);
      state.totalAmount = calculateTotal(state.items);
      saveCart(state);
    },

    clearCart: (state) => {
      state.items = [];
      state.totalAmount = 0;
      localStorage.removeItem("cart");
    },
  },

  // NEW: When backend cart loads successfully, map data into redux store format
  extraReducers: (builder) => {
    // builder.addCase(fetchCartFromBackend.fulfilled, (state, action) => {
    //   const backendItems = action.payload || [];

    //   // ⭐ CHANGE — FIXED MAPPING BASED ON ACTUAL /cart RESPONSE
    //   state.items = backendItems.map((item) => ({
    //     id: item.productVariantId, // ⭐ PRIMARY KEY
    //     name: item.productName,
    //     price: item.unitPrice,
    //     image: item.imageUrl || "", // ⭐ backend returns no image
    //     quantity: item.quantity,
    //     cartId:item.id
    //   }));

    //   state.totalAmount = calculateTotal(state.items);
    //   saveCart(state);
    // });
   builder.addCase(fetchCartFromBackend.fulfilled, (state, action) => {
  const response = action.payload;

  if (!response.status) {
    state.items = [];
    state.totalAmount = 0;
    return;
  }

  const backendItems = response.data || [];
console.log("state.items::",state.items)
  state.items = backendItems.map((item) => ({
    id: item.inventoryId || item.productVariantId,
    name: item.productName,
    price: item.salePrice || item.unitPrice,
    //image: item.imagePath || "",
    image: item.imagePath ? `${process.env.REACT_APP_API_BASE_URL}${item.imagePath}` : "",

    quantity: item.quantity,
    cartId: item.id,

    // ✅ GST from DB
    cgst: item.cgst,
    sgst: item.sgst,
    igst: item.igst,
    gstCgstAmount: item.gstCgstAmount,
    gstSgstAmount: item.gstSgstAmount,
    gstIgstAmount: item.gstIgstAmount,
    gstTotalAmount: item.gstTotalAmount,
  }));

  state.totalAmount = calculateTotal(state.items);
  saveCart(state);
});


  },
});

//  export actions
export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  clearCart,
  setCartFromBackend,
} = cartSlice.actions;

export default cartSlice.reducer;

// //  UPDATED: import createAsyncThunk
// import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

// //  NEW: API base URL
// const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

// // 🔹 Safe parse from localStorage
// const loadCart = () => {
//   try {
//     const saved = JSON.parse(localStorage.getItem("cart"));
//     if (saved && Array.isArray(saved.items)) {
//       return saved;
//     }
//   } catch (err) {
//     console.error("Failed to parse saved cart:", err);
//   }
//   return { items: [], totalAmount: 0 };
// };

// const initialState = loadCart();

// const calculateTotal = (items) =>
//   items.reduce(
//     (total, item) => total + (item.price || 0) * (item.quantity || 1),
//     0
//   );

// const saveCart = (state) => {
//   localStorage.setItem("cart", JSON.stringify(state));
// };

// //  NEW: Fetch backend cart only when user is logged in
// export const fetchCartFromBackend = createAsyncThunk(
//   "cart/fetchBackend",
//   async (_, thunkAPI) => {
//     try {
//       const response = await axios.get(`${API_BASE_URL}/mpmart/cart`, {
//         withCredentials: true,
//       });
//       return response.data; // expects list<CartEntity>
//     } catch (err) {
//       console.error("Backend cart fetch failed:", err);
//       return thunkAPI.rejectWithValue("Backend error");
//     }
//   }
// );

// const cartSlice = createSlice({
//   name: "cart",
//   initialState,
//   reducers: {
//     //  NEW – used when backend returns cart items
//     setCartFromBackend: (state, action) => {
//       state.items = action.payload || [];
//       state.totalAmount = calculateTotal(state.items);
//       saveCart(state);
//     },

//     addToCart: (state, action) => {
//       const item = action.payload;
//       const existing = state.items.find((i) => i.id === item.id);

//       if (existing) {
//         existing.quantity += 1;
//       } else {
//         state.items.push({
//           id: item.id,
//           name: item.name,
//           price: item.price || 0,
//           image: item.image || "",
//           category: item.category || "",
//           quantity: 1,
//         });
//       }

//       state.totalAmount = calculateTotal(state.items);
//       saveCart(state);
//     },

//     removeFromCart: (state, action) => {
//       state.items = state.items.filter((i) => i.id !== action.payload);
//       state.totalAmount = calculateTotal(state.items);
//       saveCart(state);
//     },

//     updateQuantity: (state, action) => {
//       const { id, quantity } = action.payload;
//       const item = state.items.find((i) => i.id === id);
//       if (item) item.quantity = Math.max(1, quantity);
//       state.totalAmount = calculateTotal(state.items);
//       saveCart(state);
//     },

//     clearCart: (state) => {
//       state.items = [];
//       state.totalAmount = 0;
//       localStorage.removeItem("cart");
//     },
//   },

//   // NEW: When backend cart loads successfully, map data into redux store format
//   extraReducers: (builder) => {
//     builder.addCase(fetchCartFromBackend.fulfilled, (state, action) => {
//       const backendItems = action.payload || [];

//       state.items = backendItems.map((item) => ({
//         id: item.inventoryId || item.productVariantId, // choose correct primary key
//         name: item.productName,
//         price: item.unitPrice,
//         image: item.imageUrl || "",
//         quantity: item.quantity,
//       }));

//       state.totalAmount = calculateTotal(state.items);
//       saveCart(state);
//     });
//   },
// });

// //  export actions (same as your original + new one)
// export const {
//   addToCart,
//   removeFromCart,
//   updateQuantity,
//   clearCart,
//   setCartFromBackend,
// } = cartSlice.actions;

// export default cartSlice.reducer;
