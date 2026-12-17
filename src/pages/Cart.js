import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Form,
  Modal,
} from "react-bootstrap";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { updateQuantity, removeFromCart, clearCart } from "../store/cartSlice";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { setCurrentOrder } from "../store/orderSlice";
import api from "../services/api";
import Swal from "sweetalert2";
import axios from "axios";
import { unwrapPincodeLookup } from "../utils/apiResponse";
import {
  PINCODE_REGEX,
  ADDRESS_REGEX,
  MAX_CART_QTY,
} from "../utils/validationConstants";
import {
  FaShoppingCart,
  FaArrowLeft,
  FaTrashAlt,
  FaMapMarkerAlt,
  FaUserAlt,
  FaPlus,
  FaMinus,
  FaLock,
  FaShieldAlt,
  FaUndo,
  FaHeadset,
  FaCheckCircle,
} from "react-icons/fa";
import { MdRadioButtonChecked, MdRadioButtonUnchecked } from "react-icons/md";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;
const APP_URL = process.env.REACT_APP_API_URL;
const DEFAULT_IMG = `${process.env.REACT_APP_IMAGE_BASE_URL}/images/no-image-available.png`;

function Cart() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const [buyNowItem, setBuyNowItem] = useState(location.state?.buyNowItem || null);
  const { items: cartItems } = useSelector((state) => state.cart);
  const [orderData, setOrderData] = useState(null);
  const { user } = useAuth();
  const { t } = useTranslation();
  const [paymentMode, setPaymentMode] = useState("ONLINE");

  // const [coupon, setCoupon] = useState(""); // TODO(#10): coupon disabled
  const [message, setMessage] = useState("");
  const [discount, setDiscount] = useState(0);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [loadingAddress, setLoadingAddress] = useState(false);

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isPermanentPinLoading, setIsPermanentPinLoading] = useState(false);
  const [fetchAddressFlag, setFetchAddressFlag] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const isBuyNow = searchParams.get("buyNow") === "true";
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    mobile: "",
    presentPinCode: "",
    presentPostOfficeName: "",
    presentStateName: "",
    districtId: "",
    stateId: "",
    presentDistrictName: "",
    presentDistrict: "",
    presentFullAddress: "",
  });

  const resetPresentAddressDerived = () => {
    setPresentPostOffices([]);
    setFormData((p) => ({
      ...p,
      presentStateName: "",
      presentDistrictName: "",
      presentDistrict: "",
      presentState: "",
      presentPostOfficeName: "",
      districtId: "",
      stateId: "",
      presentPinCode: "",
    }));
  };

  const [presentPostOffices, setPresentPostOffices] = useState([]);
  const [isPresentPinLoading, setIsPresentPinLoading] = useState(false);

  useEffect(() => {
    const fetchAddresses = async () => {
      if (!user) return;
      try {
        setLoadingAddress(true);
        const res = await api.get(
          `${APP_URL}/api/customerAddress/getCustomerAddresses?userId=${user.userId}`,
          { withCredentials: true },
        );
        if (res.data?.status === true) {
          const list = res.data.data || [];
          setAddresses(list);
          if (list.length > 0) {
            setSelectedAddressId(list[0].id);
          }
        } else {
          setAddresses([]);
          toast.error(res.data?.message || "Unable to fetch addresses");
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Unable to fetch addresses");
      } finally {
        setLoadingAddress(false);
      }
    };
    fetchAddresses();
  }, [user, fetchAddressFlag]);

  const displayItems = buyNowItem ? [buyNowItem] : cartItems;

  const fetchPincodeDetails = async (pin, type) => {
    if (!/^\d{6}$/.test(pin)) return;
    try {
      setIsPresentPinLoading(true);
      const url = `${process.env.REACT_APP_API_URL}/department/pincode/${pin}`;
      const res = await axios.get(url);
      const { ok, message, payload } = unwrapPincodeLookup(res.data);
      if (!ok || !payload) {
        toast.error(message || "Invalid pincode");
        resetPresentAddressDerived();
        return;
      }
      const districtId = payload.districtId || "";
      const stateName = payload.state || "";
      const districtName = payload.district || "";
      const postOffices = Array.isArray(payload.postOffices) ? payload.postOffices : [];
      setPresentPostOffices(postOffices);
      setFormData((p) => ({
        ...p,
        presentStateName: stateName,
        presentDistrictName: districtName,
        presentDistrict: districtId || "",
        presentState: stateName === "Madhya Pradesh" ? "Madhya Pradesh" : stateName,
        presentPostOfficeName: "",
        districtId: districtId,
      }));
    } catch (e) {
      console.error("Pincode lookup failed:", e);
      toast.error("Pincode lookup failed!");
      resetPresentAddressDerived();
    } finally {
      setIsPresentPinLoading(false);
    }
  };

  const handleSaveNewAddress = async () => {
    if (!formData.presentPinCode || !formData.presentPostOfficeName || !formData.presentFullAddress) {
      toast.error("Please fill all required fields");
      return;
    }
    if (!PINCODE_REGEX.test(formData.presentPinCode)) {
      toast.error("Please enter a valid 6-digit pincode");
      return;
    }
    if (!formData.presentStateName || !formData.presentDistrictName) {
      toast.error(
        "State and district are filled from the pincode. Please enter a valid pincode.",
      );
      return;
    }
    const addressText = formData.presentFullAddress.trim();
    if (addressText.length < 10 || addressText.length > 250) {
      toast.error("Address must be between 10 and 250 characters");
      return;
    }
    if (!ADDRESS_REGEX.test(addressText)) {
      toast.error("Address contains invalid characters");
      return;
    }
    if (addresses.length >= 10) {
      toast.error("You can save a maximum of 10 addresses");
      return;
    }
    try {
      setIsSavingAddress(true);
      const payload = {
        userId: user.userId,
        pinCode: formData.presentPinCode,
        postofficeName: formData.presentPostOfficeName,
        stateName: formData.presentStateName,
        districtName: formData.presentDistrictName,
        fullAddress: formData.presentFullAddress,
        districtId: formData.districtId,
      };
      const res = await api.post(`${APP_URL}/api/customerAddress/addCustomerAddress`, payload, { withCredentials: true });
      if (res.data?.status === true) {
        toast.success(res.data.message || "Address added successfully");
        const addedAddress = res.data.data;
        if (addedAddress) {
          setAddresses((prev) => [...prev, addedAddress]);
        }
        setFetchAddressFlag((prev) => !prev);
        setShowAddressModal(false);
      } else {
        toast.error(res.data?.message || "Unable to save address");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to save address");
    } finally {
      setIsSavingAddress(false);
      setFormData({ fullName: "", mobile: "", presentPinCode: "", presentPostOfficeName: "", presentStateName: "", districtId: "", stateId: "", presentDistrictName: "", presentDistrict: "", presentFullAddress: "" });
    }
  };

  const parsePrice = (v) => {
    if (typeof v === "number") return v;
    if (!v) return 0;
    const cleaned = String(v).replace(/[^0-9.-]+/g, "");
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : 0;
  };

  const handleQtyChange = async (cartId, newQty, unitPrice, inventoryId, availableQty) => {
    if (!Number.isFinite(newQty) || newQty < 1) newQty = 1;
    const currentItem = displayItems.find((item) => item.id === inventoryId);
    const prevQty = currentItem ? currentItem.quantity : 0;
    if (newQty > MAX_CART_QTY) {
      toast.error(`Quantity cannot exceed ${MAX_CART_QTY} per item`);
      return;
    }
    if (buyNowItem) {
      setBuyNowItem((prev) => ({ ...prev, quantity: newQty }));
      return;
    }
    if (newQty > availableQty) {
      toast.error(`Cannot increase "${currentItem.name}" above available stock (${availableQty})`);
      return;
    }
    dispatch(updateQuantity({ id: inventoryId, quantity: newQty }));
    if (!user) return;
    try {
      const totalPrice = newQty * parsePrice(unitPrice);
      const res = await api.put(
        `${APP_URL}/mpmart/updateCartQuantityAndPrice/${cartId}/${inventoryId}`,
        { quantity: newQty, totalPrice },
      );
      if (res.data.status === true) {
        const updatedCart = res.data.data;
        dispatch(updateQuantity({ id: cartId, quantity: updatedCart.quantity, totalPrice: updatedCart.totalPrice }));
      } else {
        dispatch(updateQuantity({ id: inventoryId, quantity: prevQty }));
        toast.error(res.data.message);
      }
    } catch (error) {
      dispatch(updateQuantity({ id: inventoryId, quantity: prevQty }));
      toast.error(error.response?.data?.message || "Unable to update cart quantity");
    }
  };

  const handleRemove = async (inventoryId) => {
    if (buyNowItem) { navigate("/"); return; }
    if (!user) {
      dispatch(removeFromCart(inventoryId));
      toast.success("Item removed from cart");
      return;
    }
    try {
      const res = await api.post(`${APP_URL}/mpmart/removeFromCart`, { inventoryId }, { withCredentials: true });
      if (res.data.status === true) {
        dispatch(removeFromCart(inventoryId));
        toast.success(res.data.message);
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      toast.error("Unable to remove item.");
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      const result = await Swal.fire({
        title: "Delete Address?",
        text: "Are you sure you want to delete this address?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, delete it",
        confirmButtonColor: "#d33",
      });
      if (!result.isConfirmed) return;
      const res = await api.put(
        `${APP_URL}/api/customerAddress/deleteCustomerAddress/${addressId}`,
        null,
        { withCredentials: true },
      );
      if (res.data?.status === true) {
        setAddresses((prev) => prev.filter((a) => a.id !== addressId));
        if (selectedAddressId === addressId) setSelectedAddressId(null);
        toast.success(res.data.message || "Address deleted successfully");
      } else {
        toast.error(res.data?.message || "Unable to delete address");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to delete address");
    }
  };

  const subtotal = displayItems.reduce(
    (acc, item) => acc + parsePrice(item.price) * (Number(item.quantity) || 1), 0,
  );
  const shipping = subtotal > 500 ? 0 : 0;
  const gstRate = 0.05;
  const discountAmount = (subtotal * discount) / 100;
  const gstAmount = (subtotal - discountAmount) * gstRate;
  const total = subtotal - discountAmount + gstAmount + shipping;

  // TODO(#10): Coupon disabled — fake client-only code, no real BE yet. Re-enable with real coupon API later.
  /*
  const applyCoupon = () => {
    const code = coupon.trim().toLowerCase();
    if (code === "aajeevika10") {
      setDiscount(10);
      setMessage(" Coupon applied successfully! 10% discount added.");
    } else {
      setDiscount(0);
      setMessage("Invalid coupon code.");
    }
    setTimeout(() => setMessage(""), 3000);
  };
  */

  useEffect(() => {
    if (displayItems.length === 0) setDiscount(0);
  }, [displayItems]);

  const gstSummary = displayItems.reduce(
    (acc, item) => {
      acc.cgst += (item.gstCgstAmount || 0) * item.quantity;
      acc.sgst += (item.gstSgstAmount || 0) * item.quantity;
      acc.igst += (item.gstIgstAmount || 0) * item.quantity;
      acc.total += (item.gstTotalAmount || 0) * item.quantity;
      return acc;
    },
    { cgst: 0, sgst: 0, igst: 0, total: 0 },
  );

  const createOrderOnCOD = async () => {
    if (isPlacingOrder) return;
    try {
      setIsPlacingOrder(true);
      var isCOD = 1;
      let url = `${APP_URL}/mpmart/createOrderFromCart/${isCOD}`;
      if (selectedAddressId != null) url += `?shippingAddressId=${selectedAddressId}`;
      const orderRes = await api.post(url, {}, { withCredentials: true });
      const { unwrapApiResponse, normalizeMutationResponse } = await import("../utils/apiResponse");
      const mutation = normalizeMutationResponse(orderRes.data);
      if (!mutation.ok) {
        toast.error(mutation.message || "Unable to create order. Please try again later.");
        return;
      }
      // Store order payload (not full envelope) — same as buy-now / UniPayButton
      let orderPayload = null;
      try {
        orderPayload = unwrapApiResponse(orderRes.data);
      } catch {
        orderPayload = orderRes.data?.data ?? null;
      }
      setOrderData(orderPayload);
      dispatch(setCurrentOrder(orderPayload));
      Swal.fire({ title: "Success", text: mutation.message || "Order placed successfully with Cash on Delivery", icon: "success", confirmButtonText: "OK", confirmButtonColor: "#ff4081" })
        .then((result) => { if (result.isConfirmed) { dispatch(clearCart()); navigate("/orderhistory"); } });
    } catch (error) {
      const body = error.response?.data;
      const stock = body?.data && typeof body.data === "object" ? body.data : {};
      if (stock?.errorCode === "INSUFFICIENT_STOCK") {
        const { inventoryId, availableQty } = stock;
        const failedItem = displayItems.find((item) => item.id === inventoryId || item.inventoryId === inventoryId);
        const productName = failedItem ? failedItem.name : "selected product";
        toast.error(`Quantity selected for "${productName}" exceeds available stock. Available quantity: ${availableQty}`);
        return;
      }
      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        navigate("/login", { state: { from: "/cart" } });
        return;
      }
      toast.error("Unable to create order. Please try again later.");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const createOrderForBuyNow = async () => {
    if (isPlacingOrder) return;
    try {
      setIsPlacingOrder(true);
      const payload = { inventoryId: buyNowItem.id, quantity: buyNowItem.quantity, paymentMode: 1, shippingAddressId: selectedAddressId };
      const res = await api.post(`${APP_URL}/mpmart/buyNow/createOrder`, payload, { withCredentials: true });
      const { unwrapApiResponse, normalizeMutationResponse } = await import("../utils/apiResponse");
      const mutation = normalizeMutationResponse(res.data);
      if (!mutation.ok) {
        toast.error(mutation.message || "Unable to place order");
        return;
      }
      let orderPayload = null;
      try {
        orderPayload = unwrapApiResponse(res.data);
      } catch {
        orderPayload = res.data?.data ?? null;
      }
      dispatch(setCurrentOrder(orderPayload));
      Swal.fire({ title: "Success", text: mutation.message || "Order placed successfully with Cash on Delivery", icon: "success", confirmButtonText: "OK", confirmButtonColor: "#ff4081" })
        .then((result) => { if (result.isConfirmed) { dispatch(clearCart()); navigate("/orderhistory"); } });
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to place order");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const promptLoginRequired = (message) => {
    Swal.fire({
      title: "Login Required",
      text: message,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Login",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
    }).then((result) => {
      if (result.isConfirmed) navigate("/login", { state: { from: "/cart" } });
    });
  };

  const handleAddNewAddressClick = () => {
    if (!user) {
      promptLoginRequired("Please login to add a new address.");
      return;
    }
    setShowAddressModal(true);
  };

  const handleProceedToCheckout = async () => {
    if (!user) {
      promptLoginRequired("Please login to proceed with checkout.");
      return;
    }
    if (isBuyNow) {
      // Buy Now: validate stock for both COD and Online (same API)
      try {
        const payload = {
          inventoryId: buyNowItem.id,
          quantity: buyNowItem.quantity,
          paymentMode: paymentMode === "COD" ? 1 : 0,
        };
        const response = await api.post(`${APP_URL}/mpmart/buyNow/validateInventory`, payload, { withCredentials: true });
        if (response.data.status !== true) {
          Swal.fire({ icon: "error", title: "Stock Issue", text: response.data?.message || "Item is out of stock" });
          return;
        }
      } catch (error) {
        const body = error?.response?.data;
        Swal.fire({
          icon: "error",
          title: "Stock Issue",
          text: body?.message || "Item is out of stock",
        });
        return;
      }
      if (paymentMode === "COD") {
        createOrderForBuyNow();
      } else {
        navigate("/paymentinfo", { state: { selectedAddressId, buyNowItem, isBuyNow: true } });
      }
      return;
    }
    if (displayItems.length <= 0) { alert("Please add items in cart to continue."); return; }
    // Cart: validate stock for both COD and Online
    try {
      const response = await api.post(`${APP_URL}/mpmart/validateInventory`, {}, { withCredentials: true });
      if (response.data.status !== true) {
        Swal.fire({ icon: "error", title: "Stock Issue", text: response.data?.message || "Some items are out of stock" });
        return;
      }
    } catch (error) {
      const body = error?.response?.data;
      Swal.fire({
        icon: "error",
        title: "Stock Issue",
        text: body?.message || "Some items are out of stock",
      });
      return;
    }
    if (paymentMode === "COD") {
      createOrderOnCOD();
    } else {
      navigate("/paymentinfo", { state: { selectedAddressId } });
    }
  };

  // Free shipping threshold progress
  const FREE_SHIPPING_THRESHOLD = 500;
  const shippingProgress = Math.min((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 100);
  const amountNeeded = Math.max(FREE_SHIPPING_THRESHOLD - subtotal, 0);

  return (
    <div className="cart-page">
      {/* ── Page Header ── */}
      <div className="cart-header-bar">
        <Container>
          <div className="cart-header-inner">
            <div className="cart-header-left">
              <div className="cart-header-icon-wrap">
                <FaShoppingCart className="cart-header-icon" />
              </div>
              <h1 className="cart-header-title">{t("ui.yourCart")}</h1>
            </div>
            {displayItems.length > 0 && (
              <span className="cart-item-count-badge">
                {displayItems.length} {displayItems.length === 1 ? t("ui.item") : t("ui.items")}
              </span>
            )}
          </div>
        </Container>
      </div>

      <Container className="cart-container">
        {message && (
          <div className={`cart-alert ${message.includes("✅") || message.includes("Coupon") ? "cart-alert-success" : "cart-alert-error"}`}>
            {message}
          </div>
        )}

        <Row className="g-4">
          {/* ── Left Column ── */}
          <Col lg={8}>
            {/* Cart Items Card */}
            <div className="cart-card">
              {displayItems.length === 0 ? (
                <div className="cart-empty-state">
                  <FaShoppingCart className="cart-empty-icon" />
                  <p className="cart-empty-text">{t("ui.cartEmpty")}</p>
                  <button className="cart-continue-btn" onClick={() => navigate("/")}>
                    <FaArrowLeft className="me-2" /> Start Shopping
                  </button>
                </div>
              ) : (
                <>
                  {/* Table Header */}
                  <div className="cart-table-header">
                    <span className="cart-th cart-th-product">Product</span>
                    <span className="cart-th cart-th-price">Price</span>
                    <span className="cart-th cart-th-qty">{t("ui.quantity")}</span>
                    <span className="cart-th cart-th-total">Total</span>
                    <span className="cart-th cart-th-action">Action</span>
                  </div>

                  {/* Cart Rows */}
                  <div className="cart-table-body">
                    {displayItems.map((item) => (
                      <div className="cart-row" key={item.id} id={`cart-row-${item.id}`}>
                        {/* Product cell */}
                        <div className="cart-cell cart-cell-product">
                          <div className="cart-product-img-wrap">
                            <img
                              src={item.image || DEFAULT_IMG}
                              alt={item.name}
                              className="cart-product-img"
                              onError={(e) => { e.target.onerror = null; e.target.src = DEFAULT_IMG; }}
                            />
                          </div>
                          <div className="cart-product-info">
                            <span className="cart-product-name">{item.name}</span>
                            {item.weight && <span className="cart-product-variant">{item.weight}</span>}
                            <span className="cart-product-stock">
                              <FaCheckCircle className="cart-stock-icon" /> In Stock
                            </span>
                          </div>
                        </div>
                        {/* Price cell */}
                        <div className="cart-cell cart-cell-price" data-label="Price">
                          <span className="cart-price-val">₹{parsePrice(item.price).toFixed(2)}</span>
                        </div>
                        {/* Quantity cell */}
                        <div className="cart-cell cart-cell-qty" data-label={t("ui.quantity")}>
                          <div className="cart-qty-selector">
                            <button
                              className="cart-qty-btn"
                              aria-label="Decrease quantity"
                              onClick={() => handleQtyChange(item.cartId, item.quantity - 1, item.price, item.id, item.availableQty)}
                            >
                              <FaMinus size={10} />
                            </button>
                            <span className="cart-qty-val">{item.quantity}</span>
                            <button
                              className="cart-qty-btn"
                              aria-label="Increase quantity"
                              onClick={() => handleQtyChange(item.cartId, item.quantity + 1, item.price, item.id, item.availableQty)}
                            >
                              <FaPlus size={10} />
                            </button>
                          </div>
                        </div>
                        {/* Total cell */}
                        <div className="cart-cell cart-cell-total" data-label="Total">
                          <span className="cart-total-val">₹{(parsePrice(item.price) * (Number(item.quantity) || 1)).toFixed(2)}</span>
                        </div>
                        {/* Action cell */}
                        <div className="cart-cell cart-cell-action">
                          <button
                            className="cart-delete-btn"
                            aria-label="Remove item"
                            onClick={() => handleRemove(item.id)}
                          >
                            <FaTrashAlt size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Footer Actions */}
                  <div className="cart-table-footer">
                    <button className="cart-continue-btn" onClick={() => navigate("/")}>
                      <FaArrowLeft className="me-2" /> {t("ui.continueShopping")}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* ── Delivery Address Card ── */}
            <div className="cart-card cart-address-card">
              <div className="cart-address-header">
                <FaMapMarkerAlt className="cart-address-header-icon" />
                <h2 className="cart-address-title">Delivery Address</h2>
              </div>

              {loadingAddress ? (
                <div className="cart-address-loading">
                  <div className="spinner-border spinner-border-sm" style={{ color: "#e91e63" }} />
                  <span className="ms-2 text-muted">Loading addresses...</span>
                </div>
              ) : addresses.length === 0 ? (
                <div className="cart-address-empty">
                  <div className="cart-address-empty-icon-wrap">
                    <FaUserAlt className="cart-address-empty-icon" />
                  </div>
                  <p className="cart-address-empty-text">{t("ui.noAddress")}</p>
                </div>
              ) : (
                <div className="cart-address-list">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`cart-address-item${selectedAddressId === addr.id ? " cart-address-item-selected" : ""}`}
                      onClick={() => setSelectedAddressId(addr.id)}
                    >
                      <div className="cart-address-radio">
                        {selectedAddressId === addr.id
                          ? <MdRadioButtonChecked className="cart-radio-checked" />
                          : <MdRadioButtonUnchecked className="cart-radio-unchecked" />}
                      </div>
                      <div className="cart-address-details">
                        <strong className="cart-address-full">{addr.fullAddress}</strong>
                        <span className="cart-address-sub">
                          {[addr.postOfficeName, addr.districtName, addr.stateName, addr.city, addr.pinCode].filter(Boolean).join(", ")}
                        </span>
                      </div>
                      {addr.id !== undefined && addr.id !== null && (
                        <button
                          className="cart-address-delete-btn"
                          aria-label="Delete address"
                          onClick={(e) => { e.stopPropagation(); handleDeleteAddress(addr.id); }}
                        >
                          <FaTrashAlt size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <button className="cart-add-address-btn" onClick={handleAddNewAddressClick}>
                <FaPlus className="me-2" /> Add New Address
              </button>
            </div>
          </Col>

          {/* ── Right Column: Order Summary ── */}
          <Col lg={4}>
            <div className="cart-summary-card">
              {/* Summary Header */}
              <div className="cart-summary-header">
                <div className="cart-summary-header-icon-wrap">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <path d="M8 21h8M12 17v4" />
                  </svg>
                </div>
                <h2 className="cart-summary-title">Order Summary</h2>
              </div>

              {/* Subtotal Row */}
              <div className="cart-summary-row">
                <span className="cart-summary-label">Subtotal ({displayItems.length} {displayItems.length === 1 ? "Item" : "Items"})</span>
                <span className="cart-summary-value">₹{subtotal.toFixed(2)}</span>
              </div>

              {/* Discount — TODO(#10): coupon hidden, see applyCoupon above
              {discount > 0 && (
                <div className="cart-summary-row cart-summary-discount">
                  <span className="cart-summary-label">Discount ({discount}%)</span>
                  <span className="cart-summary-value cart-discount-val">-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              */}

              {/* Shipping */}
              <div className="cart-summary-row">
                <span className="cart-summary-label">Shipping</span>
                <span className="cart-summary-value cart-shipping-free">
                  {shipping === 0 ? "Free Shipping" : `₹${shipping.toFixed(2)}`}
                </span>
              </div>

              {/* Divider */}
              <div className="cart-summary-divider" />

              {/* Total */}
              <div className="cart-summary-row cart-summary-total-row">
                <span className="cart-summary-total-label">Total Amount</span>
                <span className="cart-summary-total-val">₹{subtotal.toFixed(2)}</span>
              </div>

              {/* Payment Method */}
              <div className="cart-payment-section">
                <h3 className="cart-payment-title">Payment Method</h3>

                <div
                  className={`cart-payment-option${paymentMode === "ONLINE" ? " cart-payment-option-selected" : ""}`}
                  onClick={() => setPaymentMode("ONLINE")}
                >
                  <div className="cart-payment-radio">
                    {paymentMode === "ONLINE"
                      ? <MdRadioButtonChecked className="cart-radio-checked" />
                      : <MdRadioButtonUnchecked className="cart-radio-unchecked" />}
                  </div>
                  <div className="cart-payment-info">
                    <span className="cart-payment-name">Pay Online</span>
                    <span className="cart-payment-desc">UPI, Cards, Net Banking &amp; More</span>
                  </div>
                </div>

                <div
                  className={`cart-payment-option${paymentMode === "COD" ? " cart-payment-option-selected" : ""}`}
                  onClick={() => setPaymentMode("COD")}
                >
                  <div className="cart-payment-radio">
                    {paymentMode === "COD"
                      ? <MdRadioButtonChecked className="cart-radio-checked" />
                      : <MdRadioButtonUnchecked className="cart-radio-unchecked" />}
                  </div>
                  <div className="cart-payment-info">
                    <span className="cart-payment-name">Cash on Delivery (COD)</span>
                    <span className="cart-payment-desc">Pay when you receive your order</span>
                  </div>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                className="cart-checkout-btn"
                onClick={handleProceedToCheckout}
                disabled={isPlacingOrder}
              >
                {isPlacingOrder ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Processing...
                  </>
                ) : (
                  <>
                    <FaLock className="me-2" />
                    {paymentMode === "COD" ? t("ui.placeOrderCod") : t("ui.proceedCheckout")}
                  </>
                )}
              </button>

              {/* Trust Badges */}
              <div className="cart-trust-row">
                <div className="cart-trust-item">
                  <FaShieldAlt className="cart-trust-icon" />
                  <span className="cart-trust-label">100% Secure</span>
                  <span className="cart-trust-sub">Payments</span>
                </div>
                <div className="cart-trust-item">
                  <FaUndo className="cart-trust-icon" />
                  <span className="cart-trust-label">Easy Returns</span>
                  <span className="cart-trust-sub">Hassle Free</span>
                </div>
                <div className="cart-trust-item">
                  <FaHeadset className="cart-trust-icon" />
                  <span className="cart-trust-label">24x7 Support</span>
                  <span className="cart-trust-sub">We're here to help</span>
                </div>
              </div>
            </div>
          </Col>
        </Row>
      </Container>

      {/* ── Add Address Modal ── */}
      <Modal show={showAddressModal} onHide={() => setShowAddressModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-primary">
            🏠 Add New Address
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Pin Code *</Form.Label>
                <Form.Control
                  maxLength={6}
                  value={formData.presentPinCode}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (/^\d{0,6}$/.test(value)) {
                      setFormData((p) => ({ ...p, presentPinCode: value, presentPostOfficeName: "" }));
                      if (value.length === 6) fetchPincodeDetails(value, "present");
                    }
                  }}
                />
                {isPresentPinLoading && <div className="small text-muted mt-1">Fetching details...</div>}
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Post Office *</Form.Label>
                <Form.Select
                  value={formData.presentPostOfficeName}
                  onChange={(e) => setFormData({ ...formData, presentPostOfficeName: e.target.value })}
                >
                  <option value="">Select Post Office</option>
                  {presentPostOffices.map((po) => (
                    <option key={po.name} value={po.name}>{po.name}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3">
            <Form.Label>State</Form.Label>
            <Form.Control value={formData.presentStateName} disabled />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>District</Form.Label>
            <Form.Control value={formData.presentDistrictName} disabled />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Full Address *</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={formData.presentFullAddress}
              onChange={(e) => setFormData({ ...formData, presentFullAddress: e.target.value })}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn btn-secondary" onClick={() => setShowAddressModal(false)}>Cancel</button>
          <button
            className="btn"
            style={{ backgroundColor: "#e91e63", color: "#fff", border: "none" }}
            onClick={handleSaveNewAddress}
            disabled={isSavingAddress}
          >
            {isSavingAddress ? "Saving..." : "Save Address"}
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default Cart;
