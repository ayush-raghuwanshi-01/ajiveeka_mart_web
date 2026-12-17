import React, { useState } from "react";
import { Button, Spinner } from "react-bootstrap";
import api from "../../services/api"; // axios wrapper
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { setCurrentOrder } from "../../store/orderSlice";


// export default function UniPayButton({ selectedAddressId, isBuyNow, buyNowItem }) {
export default function UniPayButton({
  selectedAddressId,
  isBuyNow,
  buyNowItem,
  fromOrderHistory,
  selectedOrder,
}) {
  const APP_URL = process.env.REACT_APP_API_URL;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(false);
  const { items: cartItems } = useSelector((state) => state.cart);

  const handlePayNow = async () => {
    var generatedOrderId = null;

    // add 
     // Retry payment from Order History:
  // use existing order, do not create order from cart again
  if (fromOrderHistory && selectedOrder?.id) {
    generatedOrderId = selectedOrder.id;

    setOrderData(selectedOrder);
    dispatch(setCurrentOrder(selectedOrder));
  } else {     // 

    try {
      let orderRes;

      // ✅ Buy Now flow - different API, everything else same as cart
      if (isBuyNow && buyNowItem) {
        const payload = {
          inventoryId: buyNowItem.id,       // from productDetails
          quantity: buyNowItem.quantity,    // user selected qty
          paymentMode: 0,                   // 0 = Online payment
          shippingAddressId: selectedAddressId
        };
        orderRes = await api.post(
          `${APP_URL}/mpmart/buyNow/createOrder`,
          payload,
          { withCredentials: true }
        );

      // ✅ Regular cart flow - completely untouched
      } else {
        var isCOD = 0;
        let url = `${APP_URL}/mpmart/createOrderFromCart/${isCOD}`;
        if (selectedAddressId != null) {
          url += `?shippingAddressId=${selectedAddressId}`;
        }
        orderRes = await api.post(url, {}, { withCredentials: true });
      }

      // ✅ Same for both flows from here — store order payload (not full envelope)
      const orderPayload = orderRes.data?.data ?? null;
      if (!orderPayload?.orderId) {
        throw new Error(orderRes.data?.message || "Unable to create order");
      }
      console.log("order Res", orderRes.data);
      generatedOrderId = orderPayload.orderId;
      console.log("Gen: ", generatedOrderId);
      setOrderData(orderPayload);
      dispatch(setCurrentOrder(orderPayload));

    } catch (error) {
      // ✅ Insufficient stock handling - untouched
      if (
        error.response &&
        error.response.data?.status === false &&
        error.response.data?.message === "Insufficient stock for some items"
      ) {
        const { inventoryId, availableQty } = error.response.data.data || {};

        cartItems.forEach(item => {
          const rowEl = document.getElementById(`cart-row-${item.id}`);
          if (rowEl) rowEl.classList.remove("border-danger");
        });

        const failedItem = cartItems.find(
          item => item.id === inventoryId || item.inventoryId === inventoryId
        );
        const productName = failedItem ? failedItem.name : "selected product";
        const message = `Quantity selected for "${productName}" exceeds available stock. Available quantity: ${availableQty}`;
        toast.error(message);

        if (failedItem) {
          const rowEl = document.getElementById(`cart-row-${failedItem.id}`);
          if (rowEl) rowEl.classList.add("border-danger");
        }
        return;
      }

      // ✅ 401 Unauthorized - untouched
      if (error.response?.status === 401) {
        toast.error(error.response.data?.message || "Session expired. Please login again.");
        navigate("/login", { state: { from: "/cart" } });
        return;
      }

      // ✅ Other errors - untouched
      toast.error(
        error.response?.data?.message || "Unable to create order. Please try again later."
      );
      return;
    }

  } // add

    // ✅ Payment gateway code - completely untouched
    if (!generatedOrderId) return;

    try {
      setLoading(true);

      const res = await api.post("/api/payments/unipay/initiate", null, {
        params: { orderId: generatedOrderId }
      });

      console.log("res: " + res);
      const body = res?.data || {};
      if (body.status !== true) {
        alert(body.message || "Payment initiate failed. Please try again.");
        return;
      }
      const data = body.data || {};
      console.log("data: " + data);
      const { actionUrl, encRequest, serviceKey } = data;

      if (!actionUrl || !encRequest || !serviceKey) {
        console.error("UniPay initiate invalid response", data);
        alert("Payment initiate failed (invalid response). Please try again.");
        return;
      }

      console.log("UNIPAY actionUrl=", actionUrl);
      console.log("UNIPAY serviceKey(last6)=", String(serviceKey).slice(-6));
      console.log("UNIPAY encRequest(len)=", String(encRequest).length);

      // Build and submit POST form to UniPay gateway
      const form = document.createElement("form");
      form.method = "POST";
      form.action = actionUrl;

      const encInput = document.createElement("input");
      encInput.type = "hidden";
      encInput.name = "EncRequest";
      encInput.value = encRequest;
      form.appendChild(encInput);

      const skInput = document.createElement("input");
      skInput.type = "hidden";
      skInput.name = "ServiceKey";
      skInput.value = serviceKey;
      form.appendChild(skInput);

      document.body.appendChild(form);
      form.submit();

      // Cleanup
      setTimeout(() => {
        try { document.body.removeChild(form); } catch (e) { }
      }, 2000);

    } catch (e) {
      console.error("UniPay initiate error", e);
      alert("Unable to redirect to payment gateway. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  console.log("orderid", orderData);

  return (
    <Button
      variant="success"
      onClick={handlePayNow}
    >
      {loading ? <Spinner size="sm" animation="border" /> : "Pay Now"}
    </Button>
  );
}