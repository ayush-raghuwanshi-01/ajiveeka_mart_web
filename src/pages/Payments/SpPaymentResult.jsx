import React, { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Container, Card, Button, Badge } from "react-bootstrap";

export default function SpPaymentResult() {
  const location = useLocation();
  const navigate = useNavigate();

  const params = useMemo(() => {
    return new URLSearchParams(location.search || "");
  }, [location.search]);

  const spServiceId = params.get("spServiceId") || "";
  const statusRaw = params.get("status") || "UNKNOWN";
  const status = statusRaw.toUpperCase();

  const isSuccess = status === "SUCCESS" || status === "S";
  const isFailed = status === "FAILED" || status === "FAIL" || status === "F";
  const isPending = status === "PENDING" || status === "P" || status === "BOOKED";

  useEffect(() => {
    console.log("✅ SpPaymentResult rendered:", {
      pathname: location.pathname,
      search: location.search,
      spServiceId,
      status,
    });
  }, [location.pathname, location.search, spServiceId, status]);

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
    ? "Service Payment Successful"
    : isPending
    ? "Service Payment Pending"
    : isFailed
    ? "Service Payment Failed"
    : "Service Payment Status";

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
          <div style={{ fontSize: 48 }} className="mb-3">
            {statusIcon}
          </div>

          <h4 className="fw-bold mb-2">{statusTitle}</h4>

          <Badge bg={badgeVariant} className="mb-3 px-3 py-2">
            {status}
          </Badge>

          {isSuccess && (
            <p className="text-muted">
              Your service payment was completed successfully. Your service subscription
              registration is now being processed.
            </p>
          )}

          {isPending && (
            <p className="text-muted">
              Your service payment is currently pending. Please check again after a few
              minutes or visit your Service Provider dashboard for updates.
            </p>
          )}

          {isFailed && (
            <p className="text-muted">
              The service payment could not be completed. Any deducted amount will be
              reversed as per bank or payment gateway timelines.
            </p>
          )}

          <Card className="bg-light border-0 my-4">
            <Card.Body className="py-3">
              <div className="small text-muted">Service ID</div>
              <div className="fw-semibold">{spServiceId || "-"}</div>
            </Card.Body>
          </Card>

          {!spServiceId && (
            <p className="text-muted small">
              Expected URL format:
              <br />
              <code>/sp-payment/result?spServiceId=122&status=SUCCESS</code>
            </p>
          )}

          <div className="d-flex gap-2 justify-content-center mt-4">
            <Button
              variant="primary"
              onClick={() =>
                navigate("/sp/dashboard", { state: { from: "spPaymentResult" } })
              }
            >
              Go to SP Dashboard
            </Button>

            <Button
              variant="outline-secondary"
              onClick={() => navigate("/", { state: { from: "spPaymentResult" } })}
            >
              Go Home
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}
