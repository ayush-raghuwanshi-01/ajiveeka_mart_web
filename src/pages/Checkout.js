import React, { useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  ListGroup,
} from "react-bootstrap";
import { useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useDispatch } from "react-redux";
import { clearCart } from "../store/cartSlice";
import { addOrder } from "../store/orderSlice";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";

function Checkout() {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();

  //If someone tries to manually open checkout they will still get redirected to login.
  React.useEffect(() => {
    if (!user) {
      navigate("/login", { state: { from: "/checkout" } });
    }
  }, [user, navigate]);

  // ✅ Redux cart data

  const { items: cartItems = [], totalAmount } = useSelector(
    (state) => state.cart || {},
  );

  const calculatedSubtotal = cartItems.reduce(
    (acc, item) => acc + (Number(item.price) || 0) * (item.quantity || 0),
    0,
  );

  const subtotal =
    totalAmount && totalAmount > 0 ? totalAmount : calculatedSubtotal;
  const shipping = cartItems.length > 0 ? 100 : 0;
  const total = subtotal + shipping;

  const [paymentMethod, setPaymentMethod] = useState("cod");
  const dispatch = useDispatch();

  const onSubmit = (data) => {
    if (cartItems.length === 0) {
      toast.error("Your cart is empty!");
      return;
    }

    const confirmMessage = "Are you sure you want to confirm this order ?";
    const result = Swal.fire({
      title: "Confirm",
      text: confirmMessage,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) {
      return;
    }

    // ✅ Create order object
    const orderData = {
      customer: data,
      cartItems,
      total,
      paymentMethod,
    };

    // Add order to order history
    dispatch(addOrder(orderData));

    // Clear the cart
    dispatch(clearCart());

    toast.success("🎉 Order placed successfully!");
    if (!user) {
      navigate("/login", { state: { order: true } });
    } else {
      navigate("/orderhistory");
    }
    reset();
  };

  // ✅ React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();

  // ✅ Submit handler
  // const onSubmit = (data) => {
  //   if (cartItems.length === 0) {
  //     toast.error("Your cart is empty!");
  //     return;
  //   }

  //   console.log("Order details:", { ...data, cartItems, total });
  //   toast.success("🎉 Order placed successfully!");
  //   reset();
  // };

  return (
    <div
      style={{
        backgroundColor: "#ffe6ef",
        minHeight: "100vh",
        paddingBottom: "40px",
      }}
    >
     
  

      <Container className="py-5">
        <Row className="justify-content-center">
          {/* Left Column - Billing Details */}
          <Col md={7}>
            <Card className="p-4 border-0 shadow-sm mb-4">
              <h4 className="fw-semibold mb-4 border-bottom pb-2">
                Billing Details
              </h4>
              <Form onSubmit={handleSubmit(onSubmit)}>
                <Row>
                  <Col md={6} className="mb-3">
                    <Form.Label>
                      First Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="First name"
                      {...register("firstName", {
                        required: "First name is required",
                      })}
                      isInvalid={!!errors.firstName}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.firstName?.message}
                    </Form.Control.Feedback>
                  </Col>

                  <Col md={6} className="mb-3">
                    <Form.Label>
                      Last Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Last name"
                      {...register("lastName", {
                        required: "Last name is required",
                      })}
                      isInvalid={!!errors.lastName}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.lastName?.message}
                    </Form.Control.Feedback>
                  </Col>
                </Row>

                <Form.Group className="mb-3">
                  <Form.Label>
                    Street address <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="House number and street name"
                    {...register("address", {
                      required: "Address is required",
                    })}
                    isInvalid={!!errors.address}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.address?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <Row>
                  <Col md={6} className="mb-3">
                    <Form.Label>
                      Town / City <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter city"
                      {...register("city", { required: "City is required" })}
                      isInvalid={!!errors.city}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.city?.message}
                    </Form.Control.Feedback>
                  </Col>

                  <Col md={6} className="mb-3">
                    <Form.Label>
                      State <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      {...register("state", { required: "State is required" })}
                      isInvalid={!!errors.state}
                    >
                      <option value="">Select state</option>
                      <option>Madhya Pradesh</option>
                      <option>Uttar Pradesh</option>
                      <option>Maharashtra</option>
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      {errors.state?.message}
                    </Form.Control.Feedback>
                  </Col>
                </Row>

                <Row>
                  <Col md={6} className="mb-3">
                    <Form.Label>
                      PIN Code <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter PIN code"
                      {...register("pincode", {
                        required: "PIN code is required",
                        pattern: {
                          value: /^[1-9][0-9]{5}$/,
                          message: "Enter a valid 6-digit PIN code",
                        },
                      })}
                      isInvalid={!!errors.pincode}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.pincode?.message}
                    </Form.Control.Feedback>
                  </Col>

                  <Col md={6} className="mb-3">
                    <Form.Label>
                      Phone <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter phone number"
                      {...register("phone", {
                        required: "Phone number is required",
                        pattern: {
                          value: /^[6-9]\d{9}$/,
                          message: "Enter a valid 10-digit phone number",
                        },
                      })}
                      isInvalid={!!errors.phone}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.phone?.message}
                    </Form.Control.Feedback>
                  </Col>
                </Row>

                <Form.Group className="mb-3">
                  <Form.Label>
                    Email address <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="Enter email"
                    {...register("email", {
                      required: "Email is required",
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Enter a valid email address",
                      },
                    })}
                    isInvalid={!!errors.email}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.email?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <h5 className="fw-semibold mt-4 mb-3 border-top pt-3">
                  Payment Method
                </h5>
                <Form.Check
                  type="radio"
                  id="cod"
                  label="Cash on Delivery"
                  name="payment"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                />
                <Form.Check
                  type="radio"
                  id="razorpay"
                  label="Razorpay"
                  name="payment"
                  checked={paymentMethod === "razorpay"}
                  onChange={() => setPaymentMethod("razorpay")}
                />

                <Button
                  type="submit"
                  className="w-100 py-2 fw-semibold mt-4"
                  style={{
                    backgroundColor: "#ff0000",
                    border: "none",
                    borderRadius: "5px",
                  }}
                >
                  Place Order
                </Button>
              </Form>
            </Card>
          </Col>

          {/* Right Column - Order Summary */}
          <Col md={5}>
            <Card className="p-4 border-0 shadow-sm">
              <h4 className="fw-semibold mb-4 border-bottom pb-2">
                Your Order
              </h4>
              <ListGroup variant="flush">
                {cartItems.length > 0 ? (
                  cartItems.map((item) => (
                    <ListGroup.Item
                      key={item.id}
                      className="d-flex justify-content-between align-items-center"
                      style={{ borderBottom: "1px solid #eee" }}
                    >
                      <div>
                        {item.name} <strong>× {item.quantity}</strong>
                      </div>
                      <div>₹{item.price * item.quantity}</div>
                    </ListGroup.Item>
                  ))
                ) : (
                  <div className="text-center text-muted py-3">
                    🛒 Your cart is empty
                  </div>
                )}

                {cartItems.length > 0 && (
                  <>
                    <ListGroup.Item className="d-flex justify-content-between">
                      <strong>Subtotal</strong>
                      <span>₹{subtotal}</span>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between">
                      <strong>Shipping</strong>
                      <span>₹{shipping}</span>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between border-top pt-3">
                      <strong>Total</strong>
                      <span className="fw-bold text-danger">₹{total}</span>
                    </ListGroup.Item>
                  </>
                )}
              </ListGroup>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default Checkout;
