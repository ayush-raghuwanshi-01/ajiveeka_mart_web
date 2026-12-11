import React, { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Container, Card, Button, Badge } from "react-bootstrap";

export default function PaymentResult() {
  const location = useLocation();
  const navigate = useNavigate();

  const params = useMemo(() => {
    return new URLSearchParams(location.search || "");
  }, [location.search]);

  const orderId = params.get("orderId") || "";
  const statusRaw = params.get("status") || "UNKNOWN";
  const status = statusRaw.toUpperCase();

  const isSuccess = status === "SUCCESS" || status === "S";
  const isFailed = status === "FAILED" || status === "FAIL" || status === "F";
  const isPending = status === "PENDING" || status === "P" || status === "BOOKED";

  useEffect(() => {
    console.log("✅ PaymentResult rendered:", {
      pathname: location.pathname,
      search: location.search,
      orderId,
      status,
    });
  }, [location.pathname, location.search, orderId, status]);

  const badgeVariant = isSuccess
    ? "success"
    : isPending
    ? "warning"
    : isFailed
    ? "danger"
    : "secondary";

  const statusIcon = isSuccess
    ? "✅"
    : isPending
    ? "⏳"
    : isFailed
    ? "❌"
    : "ℹ️";

  const statusTitle = isSuccess
    ? "Payment Successful"
    : isPending
    ? "Payment Pending"
    : isFailed
    ? "Payment Failed"
    : "Payment Status";

  return (
    <Container
      fluid
      className="d-flex align-items-center justify-content-center"
      style={{ minHeight: "100vh", background: "#f4f6f9" }}
    >
      <Card
        className="shadow border-0"
        style={{ maxWidth: 520, width: "100%", borderRadius: 16 }}
      >
        <Card.Body className="p-4 text-center">
          {/* Status Icon */}
          <div style={{ fontSize: 48 }} className="mb-3">
            {statusIcon}
          </div>

          {/* Status Title */}
          <h4 className="fw-bold mb-2">{statusTitle}</h4>

          <Badge bg={badgeVariant} className="mb-3 px-3 py-2">
            {status}
          </Badge>

          {/* Message */}
          {isSuccess && (
            <p className="text-muted">
              Your payment was completed successfully. You can now view your order details.
            </p>
          )}

          {isPending && (
            <p className="text-muted">
              Your payment is currently pending. Please check again after a few minutes.
            </p>
          )}

          {isFailed && (
            <p className="text-muted">
              The payment could not be completed. Any deducted amount will be reversed as per
              bank or payment gateway timelines.
            </p>
          )}

          {/* Order Info */}
          <Card className="bg-light border-0 my-4">
            <Card.Body className="py-3">
              <div className="small text-muted">Order ID</div>
              <div className="fw-semibold">{orderId || "-"}</div>
            </Card.Body>
          </Card>

          {!orderId && (
            <p className="text-muted small">
              Expected URL format:
              <br />
              <code>/payment/result?orderId=122&status=SUCCESS</code>
            </p>
          )}

          {/* Actions */}
          <div className="d-flex gap-2 justify-content-center mt-4">
            <Button
              variant="primary"
              onClick={() =>
                navigate("/orderhistory", { state: { from: "paymentResult" } })
              }
            >
              View Order
            </Button>

            <Button
              variant="outline-secondary"
              onClick={() => navigate("/", { state: { from: "paymentResult" } })}
            >
              Go Home
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}
