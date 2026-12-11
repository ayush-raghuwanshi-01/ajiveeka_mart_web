import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
// import { selectCurrentOrder, clearCurrentOrder }  from '../store/orderSlice'; // <--- CHANGED: Import clearCurrentOrder
import { selectCurrentOrder } from '../store/orderSlice';
// import { selectCurrentOrder, addOrder, clearCurrentOrder } from '../store/orderSlice';
// Styles for the payNowButtonStyle and related elements are no longer needed
// but are kept here for continuity, although they will be removed from JSX.


const checkoutContainerStyle = {
  padding: '40px',
  fontFamily: 'Arial, sans-serif',
  maxWidth: '800px',
  margin: '0 auto',
};

// ... (other style definitions remain the same)
const detailsContainerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '20px 0',
  borderTop: '1px solid #eee',
  borderBottom: '1px solid #eee',
  margin: '20px 0',
};

const detailItemStyle = {
  flexGrow: 1,
  padding: '0 10px',
  borderRight: '1px solid #ddd',
};

const lastDetailItemStyle = {
  ...detailItemStyle,
  borderRight: 'none',
};

const labelStyle = {
  fontWeight: 'bold',
  color: '#555',
  fontSize: '14px',
  marginBottom: '5px',
};

const valueStyle = {
  fontSize: '16px',
  color: '#333',
};

const messageStyle = {
  margin: '30px 0',
  fontSize: '16px',
  color: '#333',
};

const buttonStyle = {
  padding: '10px 20px',
  marginRight: '10px',
  fontSize: '16px',
  cursor: 'pointer',
  border: '1px solid #ccc',
  borderRadius: '4px',
};

// const payNowButtonStyle = {
//   ...buttonStyle,
//   // 2. Updated style to make it look enabled/clickable
//   backgroundColor: '#007bff',
//   color: 'white',
//   borderColor: '#007bff',
//   fontWeight: 'bold',
// };

const cancelButtonContainerStyle = {
  display: 'inline-block',
  border: '1px solid #666',
  borderRadius: '4px',
};

const cancelButtonInnerStyle = {
  ...buttonStyle,
  backgroundColor: '#fff',
  color: '#333',
  border: 'none',
  margin: '0',
  padding: '10px 20px',
};
// ... (end of style definitions)


const CheckoutDetails = () => {
  const navigate = useNavigate();

  // Hooks for Redux state
  const order = useSelector(selectCurrentOrder);
  // const dispatch = useDispatch(); // <--- CHANGED: useDispatch is initialized but only used for cancellation

  // Define a formatter (remains the same)
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount || 0);
  };

  // Date formatting function (remains the same)
  const formatDate = (dateObject) => {
    if (!dateObject) return 'N/A';
    try {
      const { year, monthValue, dayOfMonth, hour, minute } = dateObject;
      if (year) {
        const date = new Date(year, monthValue - 1, dayOfMonth, hour || 0, minute || 0);
        return new Intl.DateTimeFormat('en-US', {
          year: 'numeric',
          month: 'long',
          day: '2-digit',
        }).format(date);
      }
    } catch (e) {
      console.error("Failed to parse date object:", dateObject, e);
    }
    return 'Date Not Available';
  };

  const orderDetails = {
    // Data is pulled from the store. Note: If PaymentInfo cleared the state, 
    // this component should ideally receive the confirmed order data (or fetch it).
    // For simplicity, we assume the data is still accessible OR we handle the null case.
    orderNumber: order?.orderNumber || 'N/A',
    date: formatDate(order?.orderDate) || 'N/A',
    total: formatCurrency(order?.totalAmount),
    paymentMethod: 'Credit Card/Debit Card/NetBanking',
  }

  // <--- REMOVED: handlePayNow function is removed as payment happens in PaymentInfo.js --->

  const handleShowOrderHistory = () => {
    // This button acts as 'Go Back/Manage Orders' now, as the order is already placed.
    // dispatch(clearCurrentOrder()); // Clear current state if necessary
    navigate('/orderhistory'); // Navigate to the confirmed order history page
  };

  // <--- CHANGED: Conditional message display --->
  const confirmationMessageStyle = {
    ...messageStyle,
    color: '#28a745', // Green color for success
    fontWeight: 'bold',
    fontSize: '18px'
  }

  // // Assume this function exists in your API service file (e.g., api.js)
  // // You need to create a real API call function here!
  // const fetchOrdersFromApi = async (userId) => {
  //   // 💡 Placeholder for actual API call
  //   // Replace this with your actual axios/fetch logic
  //   console.log("Fetching orders for user:", userId);
  //   return new Promise((resolve) =>
  //     setTimeout(() => {
  //       // ⚠️ IMPORTANT: In a real app, this array would be the response from your server
  //       resolve([
  //         // ... (Your existing staticOrders can be the fallback or initial state)
  //         {
  //           id: 1,
  //           productName: "Handmade Bamboo Basket",
  //           total: 450,
  //           status: "Delivered",
  //           date: "2025-01-15",
  //           // ... (rest of the order data)
  //         },
  //         // ...
  //       ]);
  //     }, 1000)
  //   );
  // };

  return (
    <div style={checkoutContainerStyle}>
      {/* <--- CHANGED: Heading reflects confirmation ---> */}
      <h1>Order Confirmation</h1>
      <div style={detailsContainerStyle}>
        <div style={detailItemStyle}>
          <div style={labelStyle}>Order number:</div>
          <div style={valueStyle}>{orderDetails.orderNumber}</div>
        </div>
        <div style={detailItemStyle}>
          <div style={labelStyle}>Date:</div>
          <div style={valueStyle}>{orderDetails.date}</div>
        </div>
        <div style={detailItemStyle}>
          <div style={labelStyle}>Total:</div>
          <div style={valueStyle}>{orderDetails.total}</div>
        </div>
        <div style={lastDetailItemStyle}>
          <div style={labelStyle}>Payment method:</div>
          <div style={valueStyle}>{orderDetails.paymentMethod}</div>
        </div>
      </div>

      {/* <--- CHANGED: Message reflects payment success ---> */}
      <p style={confirmationMessageStyle}>
        🎉 **Payment Successful! Your order has been placed.** Thank you for shopping with us.
      </p>

      <div>
        {/* <--- REMOVED: Pay Now button removed ---> */}
        <div style={cancelButtonContainerStyle}>
          {/* <--- CHANGED: Button text changed to reflect action ---> */}
          <button
            style={cancelButtonInnerStyle}
            onClick={handleShowOrderHistory}
          >
            Go to Order History
          </button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutDetails;