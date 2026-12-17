import React, { useEffect, useState } from "react";
import {
    Container,
    Row,
    Col,
    Card,
    Form,
    Button,
    Spinner,
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import api from "../../../services/api";
import Swal from "sweetalert2";

const ENGLISH_REGEX = /^[A-Za-z0-9\s.,()-]*$/;
const pink = { borderColor: "#d63384" };

export default function AddService() {
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

const [model, setModel] = useState({
    categoryId: "",
    subcategoryId: "",
    serviceName: "",
    description: "",
});
    const [errs, setErrs] = useState({});

    /* ---------------- FETCH CATEGORIES ---------------- */
    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const res = await api.get("/getServiceCategoriesWithChild");
            const { unwrapApiResponse } = await import("../../../utils/apiResponse");
            let list = [];
            try {
                const payload = unwrapApiResponse(res.data);
                list = Array.isArray(payload) ? payload : [];
            } catch {
                list = Array.isArray(res.data) ? res.data : [];
            }
            setCategories(list);
        } catch (error) {
            console.error("Error fetching categories:", error);
            Swal.fire("Error", "Failed to load categories", "error");
        } finally {
            setLoading(false);
        }
    };

    /* ---------------- HANDLE FIELD CHANGE ---------------- */
    const setField = (key, value) => {
        let error = "";

        if (key === "categoryId") {
            const selectedCategory = categories.find(
                (cat) => cat.id === Number(value)
            );

            setSubcategories(selectedCategory?.subcategories || []);

            setModel((prev) => ({
                ...prev,
                categoryId: value,
                subcategoryId: "",
            }));

            if (!value) error = "Category is required";
        }

        if (key === "subcategoryId") {
            setModel((prev) => ({ ...prev, subcategoryId: value }));
            if (!value) error = "Subcategory is required";
        }

        if (key === "serviceName") {
            setModel((prev) => ({ ...prev, serviceName: value }));
            if (!value.trim()) error = "Service name is required";
            else if (!ENGLISH_REGEX.test(value))
                error = "Only English characters allowed";
        }

        if (key === "description") {
            setModel((prev) => ({ ...prev, description: value }));
            if (!value.trim()) error = "Description is required";
        }



        setErrs((prev) => ({ ...prev, [key]: error }));
    };

    /* ---------------- VALIDATION ---------------- */
    const validate = () => {
        const e = {};

        if (!model.categoryId) e.categoryId = "Category is required";
        if (!model.subcategoryId)
            e.subcategoryId = "Subcategory is required";
        if (!model.serviceName.trim())
            e.serviceName = "Service name is required";
        if (!model.description.trim())
            e.description = "Description is required";
        setErrs(e);
        return Object.keys(e).length === 0;
    };

    /* ---------------- SUBMIT ---------------- */
    const submit = async () => {
    if (!validate()) return;

    const result = await Swal.fire({
        title: "Confirm",
        text: "Are you sure you want to add this service?",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Yes",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#ff4081",
        cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) return;

 const payload = {
    categoryId: Number(model.categoryId),
    subcategoryId: Number(model.subcategoryId),
    serviceName: model.serviceName.trim(),
    description: model.description.trim(),
   
    
};

    try {
        setSubmitting(true);

        const res = await api.post("/addService", payload);
        const { unwrapApiResponse } = await import("../../../utils/apiResponse");
        // Dual-read: ApiResponse.data (AddServiceDto) or legacy bare dto
        let data = res.data;
        try {
            if (res.data && typeof res.data === "object" && "status" in res.data) {
                data = unwrapApiResponse(res.data) || res.data;
            }
        } catch {
            data = res.data?.data || res.data;
        }

        // Check backend response flag
        if (data?.flag) {
            await Swal.fire("Success", data.message || res.data?.message || "Success", "success");

            setModel({
    categoryId: "",
    subcategoryId: "",
    serviceName: "",
    description: "",
   
 
});

            setSubcategories([]);
            setErrs({});
        } else {
            Swal.fire("Error", data?.message || res.data?.message || "Failed to add service", "error");
        }

    } catch (error) {
        console.error("Error adding service:", error);

        const errorMessage =
            error.response?.data?.message ||
            "Failed to add service";

        Swal.fire("Error", errorMessage, "error");
    } finally {
        setSubmitting(false);
    }
};

    const hasErrors = Object.values(errs).some((e) => e);

    return (
        <Container
            fluid
            className="p-4"
            style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
        >
          <Row className="mb-3 align-items-center">
    <Col>
        <h3 style={{ color: "#d63384", fontWeight: "bold" }}>
            Add Service
        </h3>
    </Col>

    <Col className="text-end">
        <Button
            style={{
                backgroundColor: "#ff66a3",
                border: "none",
                fontWeight: "600",
                padding: "8px 18px",
            }}
            onClick={() => navigate("/admin/view-services")}
        >
            View All Services
        </Button>
    </Col>
</Row>

            <Card className="shadow-sm">
                <Card.Body>
                    {loading ? (
                        <div className="text-center">
                            <Spinner />
                        </div>
                    ) : (
                        <Row className="g-3">
                            {/* Category Dropdown */}
                            <Col md={6}>
                                <Form.Label>
                                    Category <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={model.categoryId}
                                    onChange={(e) =>
                                        setField("categoryId", e.target.value)
                                    }
                                    isInvalid={!!errs.categoryId}
                                    style={pink}
                                >
                                    <option value="">-- Select Category --</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {errs.categoryId}
                                </Form.Control.Feedback>
                            </Col>

                            {/* Subcategory Dropdown */}
                            <Col md={6}>
                                <Form.Label>
                                    Subcategory <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={model.subcategoryId}
                                    onChange={(e) =>
                                        setField("subcategoryId", e.target.value)
                                    }
                                    isInvalid={!!errs.subcategoryId}
                                    style={pink}
                                    disabled={!model.categoryId}
                                >
                                    <option value="">-- Select Subcategory --</option>
                                    {subcategories.map((sub) => (
                                        <option key={sub.id} value={sub.id}>
                                            {sub.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {errs.subcategoryId}
                                </Form.Control.Feedback>
                            </Col>

                            {/* Service Name */}
                            <Col md={6}>
                                <Form.Label>
                                    Service Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    value={model.serviceName}
                                    onChange={(e) =>
                                        setField("serviceName", e.target.value)
                                    }
                                    isInvalid={!!errs.serviceName}
                                    style={pink}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {errs.serviceName}
                                </Form.Control.Feedback>
                            </Col>

                            {/* Description */}
                            <Col md={6}>
                                <Form.Label>
                                    Description <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    value={model.description}
                                    onChange={(e) =>
                                        setField("description", e.target.value)
                                    }
                                    isInvalid={!!errs.description}
                                    style={pink}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {errs.description}
                                </Form.Control.Feedback>
                            </Col>

                          

                        </Row>
                    )}

                    <div className="d-flex gap-2 mt-4">
                        <Button
                            disabled={submitting || hasErrors}
                            style={{ backgroundColor: "#ff66a3", border: "none" }}
                            onClick={submit}
                        >
                            {submitting ? <Spinner size="sm" /> : "Save"}
                        </Button>

                        <Button
                            variant="outline-secondary"
                            onClick={() => navigate("/admin/dashboard")}
                        >
                            Cancel
                        </Button>
                    </div>
                </Card.Body>
            </Card>
        </Container>
    );
}