import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, Container, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";

import { getUnipayPortalSsoRedirect } from "../services/unipayPortalService";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Unable to open the UniPay portal. Please try again.";

export default function GoToUnipayPortal() {
  const navigate = useNavigate();
  const requestStarted = useRef(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (requestStarted.current) return;
    requestStarted.current = true;

    const redirectToUnipay = async () => {
      try {
        setError("");
        const response = await getUnipayPortalSsoRedirect();
        const redirectUrl = response?.data?.redirectUrl;

        if (!response?.data?.success || !redirectUrl) {
          throw new Error(
            response?.data?.message || "UniPay redirect URL was not returned"
          );
        }

        const parsedUrl = new URL(redirectUrl);
        if (parsedUrl.protocol !== "https:") {
          throw new Error("Invalid UniPay redirect URL");
        }

        window.location.replace(parsedUrl.toString());
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      }
    };

    redirectToUnipay();
  }, [retryCount]);

  const retry = () => {
    requestStarted.current = false;
    setRetryCount((value) => value + 1);
  };

  return (
    <Container
      className="d-flex flex-column align-items-center justify-content-center text-center"
      style={{ minHeight: "60vh" }}
    >
      {!error ? (
        <>
          <Spinner animation="border" role="status" className="mb-3">
            <span className="visually-hidden">Loading...</span>
          </Spinner>
          <h5>Opening UniPay Portal</h5>
          <p className="text-muted mb-0">Please wait while your secure session is created.</p>
        </>
      ) : (
        <Alert variant="danger" className="w-100" style={{ maxWidth: 620 }}>
          <Alert.Heading>Unable to open UniPay Portal</Alert.Heading>
          <p>{error}</p>
          <div className="d-flex justify-content-center gap-2">
            <Button variant="danger" onClick={retry}>
              Retry
            </Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>
              Go Back
            </Button>
          </div>
        </Alert>
      )}
    </Container>
  );
}
