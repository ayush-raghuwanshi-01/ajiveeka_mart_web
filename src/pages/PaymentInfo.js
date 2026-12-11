import React from "react";
import { Container, Row, Col, Card, Button } from "react-bootstrap";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { selectCurrentOrder, addOrder } from "../store/orderSlice";
import { clearCart } from "../store/cartSlice";
import UniPayButton from "../components/Payments/UniPayButton";

const PaymentInfo = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

   const selectedAddressId = location.state?.selectedAddressId || null;
   const isBuyNow = location.state?.isBuyNow || false;      
   const buyNowItem = location.state?.buyNowItem || null;  
   
   
   const fromOrderHistory = location.state?.fromOrderHistory || false;   // add 
   const selectedOrder = location.state?.selectedOrder || null;

   console.log("selectedAddressId ::", selectedAddressId);

  // read active order from store
  const order = useSelector(selectCurrentOrder);

  const handlePaymentCompletion = () => {
    if (!order) {
      alert("Error: No active order found.");
      // Redirect back to cart or home if order is missing
      navigate("/");
      return;
    }

    // --- MOCK PAYMENT SUCCESS LOGIC ---
    alert(`Dummy payment of ₹${order.totalAmount} completed successfully!`);

    // In a real scenario, you would integrate Razorpay/other gateway here.

    // 1. Move the successfully paid order to the history list (addOrder)
    // Note: addOrder is an action that should handle the status update internally.
    dispatch(addOrder(order));

    // 2. Clear the order from the current checkout state
    // dispatch(clearCurrentOrder());

    // // Clear local Redux cart after order only when payment response is success
    dispatch(clearCart()); //do it after order confirmation

    //Cart for user is cleared from db on creating order.

    // 3. Navigate to the confirmation/details page
    navigate("/checkoutDetails");
  };

  return (
    <Container
      fluid
      className="d-flex justify-content-center align-items-center"
      style={{ minHeight: "80vh", padding: "20px" }}
    >
      <Row className="w-100 justify-content-center">
        <Col xs={12} md={8} lg={6}>
          <Card className="shadow-lg p-4 rounded-4">
            <h3 className="text-center mb-3">Proceed to Payment</h3><p></p>
           {/*} <p className="text-center text-muted mb-4">
              Order Total: ₹{order?.totalAmount || "0.00"} | Order No:{" "}
              {order?.orderNumber || "N/A"}
            </p>*/}
            
            <div className="text-center">
              {/* {
              <Button
                variant="primary"
                size="lg"
                className="px-4"
                onClick={handlePaymentCompletion} // <--- HANDLER ADDED
                disabled={!order} // Disable if no order data is found
              >
                Continue to Payment (Mock)
              </Button>
        } */}

              {/* <UniPayButton orderId={order?.orderId} disabled={!order?.orderId} selectedAddressId={selectedAddressId} isBuyNow={isBuyNow} buyNowItem={buyNowItem} /> */}
              {/* add  */}
              <UniPayButton
              orderId={order?.orderId || selectedOrder?.id}
              disabled={!(order?.orderId || selectedOrder?.id)}
              selectedAddressId={selectedAddressId}
              isBuyNow={isBuyNow}
              buyNowItem={buyNowItem}
              fromOrderHistory={fromOrderHistory}
              selectedOrder={selectedOrder}
            />
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default PaymentInfo;
