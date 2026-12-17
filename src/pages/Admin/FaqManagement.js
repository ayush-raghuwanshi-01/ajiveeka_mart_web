import React, { useEffect, useState, useContext } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Table,
  Spinner,
  Badge,
  Pagination,
  Alert,
} from "react-bootstrap";
import { AuthContext } from "../../context/AuthContext";
import api from "../../services/api";
import Swal from "sweetalert2";
const pinkTheme = {
  backgroundColor: "#ffe6f0",
  color: "#d63384",
  borderColor: "#f8c1d9",
};

export default function FaqManagement() {
  const { user } = useContext(AuthContext);

  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [alertInfo, setAlertInfo] = useState({
    show: false,
    message: "",
    variant: "success",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [model, setModel] = useState({
    id: null,
    questionEn: "",
    answerEn: "",
    questionHi: "",
    answerHi: "",
    isActive: true,
  });

  const [errors, setErrors] = useState({});
  const BASE_PATH = "/home";

  //test
  const [samagraId, setSamagraId] = useState("");
const [samagraData, setSamagraData] = useState(null);
const [samagraLoading, setSamagraLoading] = useState(false);

const fetchSamagraData = async () => {
  if (!samagraId) {
    triggerAlert("Please enter Samagra ID", "danger");
    return;
  }

  setSamagraLoading(true);

  try {
    const res = await api.get(
      `/srlm-on-wheels/samagra/${samagraId}`
    );

    console.log("Samagra Response", res.data);

    setSamagraData(res.data);

  } catch (error) {

    console.error(error);

    triggerAlert(
      "Failed to fetch Samagra data",
      "danger"
    );

  } finally {

    setSamagraLoading(false);
  }
};
//test

  const triggerAlert = (msg, type = "success") => {
    setAlertInfo({ show: true, message: msg, variant: type });
    setTimeout(
      () => setAlertInfo({ show: false, message: "", variant: "success" }),
      3000,
    );
  };

  const fetchFaqs = async () => {
    setLoading(true);
    try {
      const res = await api.get(`${BASE_PATH}/faqsall`);
      const { unwrapApiResponse } = await import("../../utils/apiResponse");
      const payload = unwrapApiResponse(res.data);
      setFaqs(Array.isArray(payload) ? payload : Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to fetch FAQs", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, []);

  // --- Validation Logic ---
  const validateForm = () => {
    const newErrors = {};
    if (!model.questionEn?.trim())
      newErrors.questionEn = "English Question is required";
    if (!model.questionHi?.trim())
      newErrors.questionHi = "हिंदी प्रश्न अनिवार्य है";
    if (!model.answerEn?.trim())
      newErrors.answerEn = "English Answer is required";
    if (!model.answerHi?.trim()) newErrors.answerHi = "हिंदी उत्तर अनिवार्य है";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const setField = (k, v) => {
    setModel((m) => ({ ...m, [k]: v }));

    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: null }));
  };

  const resetForm = () => {
    setModel({
      id: null,
      questionEn: "",
      answerEn: "",
      questionHi: "",
      answerHi: "",
      isActive: true,
    });
    setIsEditing(false);
    setErrors({});
  };

  const handleEdit = (item) => {
    setIsEditing(true);
    setModel({ ...item });
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      triggerAlert("Please fill all required fields", "danger");
      return;
    }

    const confirmMessage = isEditing
      ? "Are you sure you want to update this FAQ?"
      : "Are you sure you want to add this FAQ?";
    const result = await Swal.fire({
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

    setSubmitting(true);
    try {
      const res = isEditing
        ? await api.put(`${BASE_PATH}/faqs/${model.id}`, model)
        : await api.post(`${BASE_PATH}/faqs`, model);
      if (res.data?.status === false) {
        triggerAlert(res.data?.message || "Error saving FAQ", "danger");
        return;
      }
      triggerAlert(res.data?.message || (isEditing ? "FAQ updated successfully!" : "FAQ added successfully!"));
      resetForm();
      fetchFaqs();
    } catch (e) {
      triggerAlert(e?.response?.data?.message || "Error saving data. Check server connection.", "danger");
    } finally {
      setSubmitting(false);
    }
  };

  // const handleDelete = async (id) => {
  //   if (window.confirm("Are you sure?")) {
  //     try {
  //       await api.delete(`${BASE_PATH}/faqs/${id}`);
  //       triggerAlert("FAQ deleted successfully!", "warning");
  //       fetchFaqs();
  //     } catch (e) {
  //       triggerAlert("Delete failed", "danger");
  //     }
  //   }
  // };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Confirm",
      text: "Are you sure you want to delete this FAQ?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await api.delete(`${BASE_PATH}/faqs/${id}`);
      if (res.data?.status === false) {
        triggerAlert(res.data?.message || "Delete failed", "danger");
        return;
      }
      triggerAlert(res.data?.message || "FAQ deleted successfully!", "warning");
      fetchFaqs();
    } catch (e) {
      triggerAlert(e?.response?.data?.message || "Delete failed", "danger");
    }
  };

  // Pagination Helper
  const currentFaqs = faqs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );
  const totalPages = Math.ceil(faqs.length / itemsPerPage);

  return (
    <Container
      fluid
      className="p-4"
      style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
    >
      {alertInfo.show && (
        <Alert
          variant={alertInfo.variant}
          className="shadow sticky-top"
          dismissible
          onClose={() => setAlertInfo({ ...alertInfo, show: false })}
        >
          {alertInfo.message}
        </Alert>
      )}

      {/* FORM SECTION WITH VALIDATION */}
      <Card className="shadow-sm border-0 mb-4">
        <Card.Header style={pinkTheme}>
          <h4 className="mb-0">
            {isEditing ? "📝 Edit FAQ" : "➕ Add New FAQ"}
          </h4>
        </Card.Header>
        <Card.Body>
          <Form noValidate>
            <Row>
              <Col md={6} className="mb-3">
                <Form.Label className="fw-bold">
                  Question (EN) <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={model.questionEn}
                  onChange={(e) => setField("questionEn", e.target.value)}
                  isInvalid={!!errors.questionEn}
                  placeholder="Type English question here..."
                />
                <Form.Control.Feedback type="invalid">
                  {errors.questionEn}
                </Form.Control.Feedback>
              </Col>
              <Col md={6} className="mb-3">
                <Form.Label className="fw-bold">
                  प्रश्न (HI) <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={model.questionHi}
                  onChange={(e) => setField("questionHi", e.target.value)}
                  isInvalid={!!errors.questionHi}
                  placeholder="यहाँ हिंदी प्रश्न लिखें..."
                />
                <Form.Control.Feedback type="invalid">
                  {errors.questionHi}
                </Form.Control.Feedback>
              </Col>
              <Col md={6} className="mb-3">
                <Form.Label className="fw-bold">
                  Answer (EN) <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={model.answerEn}
                  onChange={(e) => setField("answerEn", e.target.value)}
                  isInvalid={!!errors.answerEn}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.answerEn}
                </Form.Control.Feedback>
              </Col>
              <Col md={6} className="mb-3">
                <Form.Label className="fw-bold">
                  उत्तर (HI) <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={model.answerHi}
                  onChange={(e) => setField("answerHi", e.target.value)}
                  isInvalid={!!errors.answerHi}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.answerHi}
                </Form.Control.Feedback>
              </Col>
            </Row>

            <div className="d-flex align-items-center gap-4">
              <Form.Check
                type="switch"
                id="activeStatus"
                label="Active"
                checked={model.isActive}
                onChange={(e) => setField("isActive", e.target.checked)}
              />
              <div className="ms-auto d-flex gap-2">
                <Button
                  disabled={submitting}
                  style={{ backgroundColor: "#d63384", border: "none" }}
                  onClick={handleSubmit}
                >
                  {submitting ? <Spinner size="sm" /> : "Submit Data"}
                </Button>
                <Button variant="outline-secondary" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </div>
          </Form>
        </Card.Body>
      </Card>

      {/* FAQ LIST */}
      <Card className="shadow-sm border-0">
        <Card.Header
          style={pinkTheme}
          className="d-flex justify-content-between align-items-center"
        >
          <h4 className="mb-0">📋 FAQ List</h4>
          <Button variant="light" size="sm" onClick={fetchFaqs}>
            🔄 Refresh
          </Button>
        </Card.Header>
        <Table hover responsive className="mb-0 align-middle">
          <thead className="bg-light">
            <tr>
              <th className="ps-3">#</th>
              <th>Question</th>
              <th>Answer</th>
              <th className="text-center">Status</th>
              <th className="text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {!loading &&
              currentFaqs.map((f, i) => (
                <tr key={f.id}>
                  <td className="ps-3">
                    {(currentPage - 1) * itemsPerPage + i + 1}
                  </td>
                  <td>
                    <div className="fw-bold">{f.questionEn}</div>
                    <div className="small text-muted">{f.questionHi}</div>
                  </td>
                  <td>
                    <div className="small">{f.answerEn}</div>
                    <div className="small text-muted">{f.answerHi}</div>
                  </td>
                  <td className="text-center">
                    <Badge bg={f.isActive ? "success" : "danger"}>
                      {f.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="text-center">
                    <Button
                      size="sm"
                      variant="outline-primary"
                      className="me-2"
                      onClick={() => handleEdit(f)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => handleDelete(f.id)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
          </tbody>
        </Table>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <Card.Footer className="bg-white d-flex justify-content-center border-0">
            <Pagination className="mb-0">
              <Pagination.Prev
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              />
              {[...Array(totalPages)].map((_, i) => (
                <Pagination.Item
                  key={i + 1}
                  active={i + 1 === currentPage}
                  onClick={() => setCurrentPage(i + 1)}
                >
                  {i + 1}
                </Pagination.Item>
              ))}
              <Pagination.Next
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
              />
            </Pagination>
          </Card.Footer>
        )}
      </Card>

    {/* SAMAGRA TEST SECTION */}
  {/* 
<Card className="shadow-sm border-0 mt-4">
  <Card.Header style={pinkTheme}>
    <h4 className="mb-0">
      🪪 Samagra API Test
    </h4>
  </Card.Header>

  <Card.Body>

    <Row className="align-items-end">

      <Col md={6}>
        <Form.Label className="fw-bold">
          Enter Samagra ID
        </Form.Label>

        <Form.Control
          type="text"
          value={samagraId}
          onChange={(e) =>
            setSamagraId(e.target.value)
          }
          placeholder="Enter Samagra ID"
        />
      </Col>

      <Col md={3}>
        <Button
          style={{
            backgroundColor: "#d63384",
            border: "none",
            width: "100%",
          }}
          onClick={fetchSamagraData}
          disabled={samagraLoading}
        >
          {samagraLoading ? (
            <Spinner size="sm" />
          ) : (
            "Fetch Data"
          )}
        </Button>
      </Col>
    </Row>

  

    {samagraData && (
      <Card className="mt-4 border-0 bg-light">
        <Card.Body>

          <h5 className="mb-3">
            Samagra Response
          </h5>

          <pre
            style={{
              whiteSpace: "pre-wrap",
              fontSize: "14px",
            }}
          >
            {JSON.stringify(
              samagraData,
              null,
              2
            )}
          </pre>

        </Card.Body>
      </Card>
    )}

  </Card.Body>
</Card>
*/}

    </Container>
  );
}
