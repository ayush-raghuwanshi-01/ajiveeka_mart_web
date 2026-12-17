import React, { useEffect, useMemo, useState } from "react";
import {
    Container,
    Row,
    Col,
    Card,
    Table,
    Spinner,
    Badge,
    Button,
    Form,
    Pagination,
    InputGroup,
} from "react-bootstrap";

import { useNavigate } from "react-router-dom";
import api from "../../../services/api";
import Swal from "sweetalert2";

export default function ViewAllServices() {

    const navigate = useNavigate();

    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);

    // ================= PAGINATION =================

    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize, setPageSize] = useState(10);

    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    // ================= SEARCH =================

    const [search, setSearch] = useState("");

    // ================= SORT =================

    const [sortBy, setSortBy] = useState("id");
    const [sortDir, setSortDir] = useState("desc");

    // ================= FILTER =================

    const [categoryId, setCategoryId] = useState("");
    const [subCategoryId, setSubCategoryId] = useState("");

    // ================= DROPDOWN DATA =================

    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);

    // ================= FETCH SERVICES =================

    useEffect(() => {

        fetchServices();

    }, [
        currentPage,
        pageSize,
        sortBy,
        sortDir,
        categoryId,
        subCategoryId,
    ]);

    // ================= FETCH CATEGORY =================

    useEffect(() => {

        fetchCategories();

    }, []);

    const fetchCategories = async () => {

        try {

            const res = await api.get(
                "/getServiceCategoriesWithChild"
            );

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

            console.error(error);

        }
    };

    // ================= SUBCATEGORY FILTER =================

    useEffect(() => {

        if (!categoryId) {

            setSubcategories([]);
            setSubCategoryId("");

            return;
        }

        const selectedCategory = categories.find(
            (item) => item.id === Number(categoryId)
        );

        setSubcategories(
            selectedCategory?.subcategories || []
        );

        setSubCategoryId("");

    }, [categoryId, categories]);

    // ================= FETCH SERVICES =================

    const fetchServices = async () => {

        try {

            setLoading(true);

            const params = {
                page: currentPage,
                size: pageSize,
                sortBy,
                sortDir,
            };

            if (search?.trim()) {
                params.search = search;
            }

            if (categoryId) {
                params.categoryId = categoryId;
            }

            if (subCategoryId) {
                params.subCategoryId = subCategoryId;
            }

            const res = await api.get(
                "/getAllServices",
                { params }
            );

            const { unwrapPageData } = await import("../../../utils/apiResponse");
            const pageData = unwrapPageData(res.data);
            setServices(pageData.content || []);
            setTotalPages(pageData.totalPages || 0);
            setTotalElements(pageData.totalElements || 0);

        } catch (error) {

            console.error(error);

            Swal.fire({
                icon: "error",
                title: "Error",
                text: "Failed to fetch services",
                confirmButtonColor: "#ff4d94",
            });

        } finally {

            setLoading(false);
        }
    };

    // ================= SEARCH =================

    const handleSearch = () => {

        setCurrentPage(0);

        fetchServices();
    };

    // ================= RESET =================

    const handleReset = () => {

        setSearch("");

        setCategoryId("");

        setSubCategoryId("");

        setSortBy("id");

        setSortDir("desc");

        setCurrentPage(0);

        setPageSize(10);

        fetchServices();
    };

    return (

        <Container
            fluid
            className="p-4"
            style={{
                backgroundColor: "#fff5f8",
                minHeight: "100vh",
            }}
        >

            {/* ================= HEADER ================= */}

            <Row className="mb-3 align-items-center">

                <Col>

                    <h3
                        style={{
                            color: "#ff4d94",
                            fontWeight: "700",
                        }}
                    >
                        View All Services
                    </h3>

                </Col>

                <Col className="text-end">

                    <Button
                        onClick={() => navigate(-1)}
                        style={{
                            backgroundColor: "#ff4d94",
                            border: "none",
                        }}
                    >
                        Back
                    </Button>

                </Col>

            </Row>

            {/* ================= FILTER CARD ================= */}

            <Card className="border-0 shadow-sm mb-4 rounded-4">

                <Card.Body>

                    <Row className="g-3 align-items-end">

                        {/* SEARCH */}

                        <Col md={3}>

                            <Form.Label
                                className="fw-semibold"
                            >
                                Search
                            </Form.Label>

                            <InputGroup>

                                <Form.Control
                                    type="text"
                                    placeholder="Search Service..."
                                    value={search}
                                    onChange={(e) =>
                                        setSearch(
                                            e.target.value
                                        )
                                    }
                                />

                            </InputGroup>

                        </Col>

                        {/* CATEGORY */}

                        <Col md={2}>

                            <Form.Label
                                className="fw-semibold"
                            >
                                Category
                            </Form.Label>

                            <Form.Select
                                value={categoryId}
                                onChange={(e) =>
                                    setCategoryId(
                                        e.target.value
                                    )
                                }
                            >

                                <option value="">
                                    All Categories
                                </option>

                                {categories.map((cat) => (

                                    <option
                                        key={cat.id}
                                        value={cat.id}
                                    >
                                        {cat.name}
                                    </option>

                                ))}

                            </Form.Select>

                        </Col>

                        {/* SUBCATEGORY */}

                        <Col md={2}>

                            <Form.Label
                                className="fw-semibold"
                            >
                                Subcategory
                            </Form.Label>

                            <Form.Select
                                value={subCategoryId}
                                onChange={(e) =>
                                    setSubCategoryId(
                                        e.target.value
                                    )
                                }
                            >

                                <option value="">
                                    All Subcategories
                                </option>

                                {subcategories.map((sub) => (

                                    <option
                                        key={sub.id}
                                        value={sub.id}
                                    >
                                        {sub.name}
                                    </option>

                                ))}

                            </Form.Select>

                        </Col>

                        {/* SORT BY */}

                        <Col md={2}>

                            <Form.Label
                                className="fw-semibold"
                            >
                                Sort By
                            </Form.Label>

                            <Form.Select
                                value={sortBy}
                                onChange={(e) =>
                                    setSortBy(
                                        e.target.value
                                    )
                                }
                            >

                                <option value="id">
                                    Latest
                                </option>

                                <option value="serviceName">
                                    Service Name
                                </option>

                                <option value="serviceSubscriptionAmount">
                                    Amount
                                </option>

                            </Form.Select>

                        </Col>

                        {/* SORT DIRECTION */}

                        <Col md={1}>

                            <Form.Label
                                className="fw-semibold"
                            >
                                Order
                            </Form.Label>

                            <Form.Select
                                value={sortDir}
                                onChange={(e) =>
                                    setSortDir(
                                        e.target.value
                                    )
                                }
                            >

                                <option value="asc">
                                    ASC
                                </option>

                                <option value="desc">
                                    DESC
                                </option>

                            </Form.Select>

                        </Col>

                        {/* BUTTONS */}

                        <Col
                            md={2}
                            className="d-flex gap-2"
                        >

                            <Button
                                onClick={handleSearch}
                                style={{
                                    backgroundColor: "#ff4d94",
                                    border: "none",
                                    width: "100%",
                                }}
                            >
                                Search
                            </Button>

                            <Button
                                variant="secondary"
                                onClick={handleReset}
                                style={{
                                    width: "100%",
                                }}
                            >
                                Reset
                            </Button>

                        </Col>

                    </Row>

                </Card.Body>

            </Card>

            {/* ================= TABLE CARD ================= */}

            <Card className="border-0 shadow-sm rounded-4">

                <Card.Body>

                    {loading ? (

                        <div className="text-center py-5">

                            <Spinner
                                animation="border"
                                variant="danger"
                            />

                        </div>

                    ) : (

                        <>

                            {/* TOP SECTION */}

                            <div className="d-flex justify-content-between align-items-center mb-3">

                                <div
                                    style={{
                                        fontWeight: "600",
                                        color: "#444",
                                    }}
                                >
                                    Total Records :
                                    <span
                                        style={{
                                            color: "#ff4d94",
                                            marginLeft: "5px",
                                        }}
                                    >
                                        {totalElements}
                                    </span>
                                </div>

                                <Form.Select
                                    value={pageSize}
                                    onChange={(e) => {

                                        setPageSize(
                                            Number(
                                                e.target.value
                                            )
                                        );

                                        setCurrentPage(0);
                                    }}
                                    style={{
                                        width: "100px",
                                    }}
                                >

                                    <option value={10}>
                                        10
                                    </option>

                                    <option value={25}>
                                        25
                                    </option>

                                    <option value={50}>
                                        50
                                    </option>

                                </Form.Select>

                            </div>

                            {/* TABLE */}

                            <div className="table-responsive">

                                <Table
                                    bordered
                                    hover
                                    className="align-middle"
                                >

                                    <thead
                                        style={{
                                            backgroundColor: "#ff4d94",
                                            color: "#fff",
                                        }}
                                    >

                                        <tr>

                                            <th>#</th>

                                            <th>
                                                Service
                                            </th>

                                            <th>
                                                Category
                                            </th>

                                            <th>
                                                Subcategory
                                            </th>

                                            <th>
                                                Amount
                                            </th>

                                            <th>
                                                GST %
                                            </th>

                                            <th>
                                                Status
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {services.length > 0 ? (

                                            services.map(
                                                (
                                                    item,
                                                    index
                                                ) => (

                                                    <tr
                                                        key={
                                                            item.serviceId
                                                        }
                                                    >

                                                        <td>

                                                            {
                                                                currentPage *
                                                                pageSize +
                                                                index +
                                                                1
                                                            }

                                                        </td>

                                                        <td>

                                                            <div
                                                                style={{
                                                                    fontWeight: "600",
                                                                    color: "#ff4d94",
                                                                }}
                                                            >
                                                                {
                                                                    item.serviceName
                                                                }
                                                            </div>

                                                            <small className="text-muted">

                                                                {
                                                                    item.description
                                                                }

                                                            </small>

                                                        </td>

                                                        <td>
                                                            {
                                                                item.categoryName
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                item.subcategoryName
                                                            }
                                                        </td>

                                                        <td>

                                                            ₹{" "}

                                                            {
                                                                item.serviceSubscriptionAmount
                                                            }

                                                        </td>

                                                        <td>

                                                            {
                                                                item.serviceGstPercent
                                                            }%

                                                        </td>

                                                        <td>

                                                            <Badge
                                                                bg={
                                                                    item.status === "ACTIVE"
                                                                        ? "success"
                                                                        : "secondary"
                                                                }
                                                            >
                                                                {
                                                                    item.status
                                                                }
                                                            </Badge>

                                                        </td>

                                                    </tr>

                                                )
                                            )

                                        ) : (

                                            <tr>

                                                <td
                                                    colSpan={7}
                                                    className="text-center py-4"
                                                >
                                                    No Services Found
                                                </td>

                                            </tr>

                                        )}

                                    </tbody>

                                </Table>

                            </div>

                            {/* ================= PAGINATION ================= */}

                            <div className="d-flex justify-content-center mt-4">

                                <Pagination>

                                    <Pagination.First
                                        disabled={currentPage === 0}
                                        onClick={() =>
                                            setCurrentPage(0)
                                        }
                                    />

                                    <Pagination.Prev
                                        disabled={currentPage === 0}
                                        onClick={() =>
                                            setCurrentPage(
                                                currentPage - 1
                                            )
                                        }
                                    />

                                    {[...Array(totalPages).keys()]
                                        .slice(
                                            Math.max(
                                                0,
                                                currentPage - 2
                                            ),
                                            Math.min(
                                                totalPages,
                                                currentPage + 3
                                            )
                                        )
                                        .map((page) => (

                                            <Pagination.Item
                                                key={page}
                                                active={
                                                    page === currentPage
                                                }
                                                onClick={() =>
                                                    setCurrentPage(
                                                        page
                                                    )
                                                }
                                            >
                                                {page + 1}
                                            </Pagination.Item>

                                        ))}

                                    <Pagination.Next
                                        disabled={
                                            currentPage ===
                                            totalPages - 1
                                        }
                                        onClick={() =>
                                            setCurrentPage(
                                                currentPage + 1
                                            )
                                        }
                                    />

                                    <Pagination.Last
                                        disabled={
                                            currentPage ===
                                            totalPages - 1
                                        }
                                        onClick={() =>
                                            setCurrentPage(
                                                totalPages - 1
                                            )
                                        }
                                    />

                                </Pagination>

                            </div>
                        </>
                    )}

                </Card.Body>

            </Card>

        </Container>
    );
}