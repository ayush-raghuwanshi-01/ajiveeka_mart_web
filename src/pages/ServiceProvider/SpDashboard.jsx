import React, { useState, useEffect } from "react";
import { Container, Card, Button, Spinner, Alert, Badge, Table } from "react-bootstrap";
import api from "../../services/api";
import { toast } from "react-toastify";

import { useAuth } from "../../context/AuthContext";
import { LogoutModal } from "../../components/Modal/LogoutModal";

const SpDashboard = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payLoadingId, setPayLoadingId] = useState(null); 

  // Auth Context aur Modal State Setup
  const { logoutUser } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    fetchMyServices();
  }, []);

  const fetchMyServices = async () => {
    try {
      setLoading(true);
      const res = await api.get("/srlm-on-wheels/getLoggedInSpServicesList"); 
      
      if (res.data?.status) {
        setServices(res.data.object || []);
      } else {
        toast.error(res.data?.message || "Failed to fetch services.");
      }
    } catch (err) {
      console.error("Services Fetch Error:", err);
      toast.error("Error loading your services.");
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = async (serviceProviderServiceId) => {
    if (!serviceProviderServiceId) return;

    try {
      setPayLoadingId(serviceProviderServiceId);

      const res = await api.post(`/srlm-on-wheels/unipay/initiate/${serviceProviderServiceId}`);
      
      const data = res?.data || {};

      console.log("data is ->",data)
      const { actionUrl, encRequest, serviceKey } = data;

      if (!actionUrl || !encRequest || !serviceKey) {
        toast.error("Invalid payment gateway response.");
        return;
      }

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

      // Form Cleanup from DOM (As per Aajiveekamart standard)
      setTimeout(() => {
        try { document.body.removeChild(form); } catch (e) { }
      }, 2000);

    } catch (err) {
      console.error("Payment Initiate Error:", err);
      toast.error("Failed to initiate payment. Please try again.");
    } finally {
      setPayLoadingId(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status?.toUpperCase()) {
      case "ACCEPTED": 
      case "APPROVED": return "success";
      case "REJECTED": return "danger";
      case "PENDING": return "warning";
      default: return "secondary";
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const handleLogout = () => {
    logoutUser("manual");
    setShowLogoutModal(false);
  };

  if (loading) {
    return (
      <Container className="text-center mt-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading your services...</p>
      </Container>
    );
  }

  return (
    <Container fluid className="mt-5 mb-5 px-4">
      <Card className="shadow-sm rounded-4 border-0">
        
        <Card.Header className="bg-white border-0 pt-4 pb-0 d-flex justify-content-between align-items-center">
          <div>
            <h4 className="fw-bold text-primary mb-1">Service Provider Services</h4>
            <p className="text-muted mb-0">Track your applied services and manage payments.</p>
          </div>
          <Button 
            variant="outline-danger" 
            className="fw-bold px-4" 
            onClick={() => setShowLogoutModal(true)}
          >
            Logout
          </Button>
        </Card.Header>

        <Card.Body>
          {services.length === 0 ? (
            <Alert variant="info" className="text-center mt-3">
              No services found. You haven't added any services yet.
            </Alert>
          ) : (
            <div className="table-responsive">
              <Table hover bordered className="align-middle text-center mt-3" style={{ whiteSpace: "nowrap" }}>
                <thead className="table-light">
                  <tr>
                    <th>Sr.No.</th>
                    <th>Service Name</th>
                    <th>Status</th>
                    <th>Sub. Amount (₹)</th>
                    <th>Activation Start Date </th>
                    <th>Activation End Date</th>
                    <th>Enabled</th>
                    <th>Remarks</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service, index) => (
                    <tr key={service.serviceProviderServiceId || index}>
                      <td>{index + 1}</td>
                      <td className="fw-semibold text-start">
                        {service.serviceName} 
                      </td>
                      <td>
                        <Badge bg={getStatusBadge(service.approvalStatusName)}>
                          {service.approvalStatusName}
                        </Badge>
                      </td>
                      <td className="text-success fw-bold">
                        ₹{service.subscriptionAmount || 0}
                      </td>
                      <td>{formatDate(service.activationStartDate)}</td>
                      <td>{formatDate(service.activationEndDate)}</td>
                      <td>
                        {service.isEnable ? (
                          <Badge bg="success">Yes</Badge>
                        ) : (
                          <Badge bg="secondary">No</Badge>
                        )}
                      </td>
                      <td className="text-muted small">
                        {service.rejectRemark || "-"}
                      </td>
                      <td>
                        {service.approvalStatusId === 2 && !service.isEnable ? (
                          <Button
                            variant="success"
                            size="sm"
                            className="px-3 shadow-sm"
                            onClick={() => handlePayNow(service.serviceProviderServiceId)}
                            disabled={payLoadingId === service.serviceProviderServiceId}
                          >
                            {payLoadingId === service.serviceProviderServiceId ? (
                              <Spinner size="sm" animation="border" />
                            ) : (
                              "Pay Now"
                            )}
                          </Button>
                        ) : service.isEnable ? (
                          <span className="text-success fw-bold">Active</span>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Logout Modal Component */}
      <LogoutModal 
        show={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={handleLogout} 
      />
      
    </Container>
  );
};

export default SpDashboard;