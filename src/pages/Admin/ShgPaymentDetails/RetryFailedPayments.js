import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  Col,
  Container,
  Form,
  InputGroup,
  Row,
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { useAuth } from "../../../context/AuthContext";
import {
  createRetrySanctionOrder,
  getEligibleFailedPayments,
} from "../../../services/retryFailedPaymentService";

const PINK = "#d63384";

const extractMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

// Wait until React has removed the loader from the browser before opening Swal.
const waitForNextPaint = () =>
  new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(resolve);
    });
  });

export default function RetryFailedPayments() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isViewOnlyUser = user?.userId === 3;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const size = 10;

  const [rows, setRows] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const formatAmount = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getEligibleFailedPayments();
      setRows(Array.isArray(data) ? data : []);
      setSelectedIds([]);
      setPage(0);
    } catch (error) {
      console.error("Failed payments fetch failed:", error);
      setRows([]);
      await Swal.fire({
        icon: "error",
        title: "Error",
        text: extractMessage(error, "Failed payments could not be loaded."),
        confirmButtonColor: PINK,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;

    const value = search.trim().toLowerCase();
    return rows.filter((row) =>
      [
        row.originalSanctionOrderNumber,
        row.portalReferenceNo,
        row.beneficiaryId,
        row.shgMemberCode,
        row.shgMemberName,
        row.maskedAccountNumber,
        row.ifscCode,
        row.orderNo,
        row.productName,
        row.failureReason,
      ]
        .filter((item) => item !== null && item !== undefined)
        .join(" ")
        .toLowerCase()
        .includes(value)
    );
  }, [rows, search]);

  const paginatedRows = useMemo(() => {
    const start = page * size;
    return filteredRows.slice(start, start + size);
  }, [filteredRows, page]);

  const selectedOriginalSo = useMemo(() => {
    const selected = rows.find((row) => selectedIds.includes(row.detailId));
    return selected?.originalSanctionOrderNumber || null;
  }, [rows, selectedIds]);

  const selectionSummary = useMemo(
    () =>
      rows.reduce(
        (summary, row) => {
          if (selectedIds.includes(row.detailId)) {
            summary.selectedRows += 1;
            summary.totalAmount += Number(row.amount || 0);
          }
          return summary;
        },
        { selectedRows: 0, totalAmount: 0 }
      ),
    [rows, selectedIds]
  );

  const handleSelect = async (row) => {
    if (isViewOnlyUser) return;

    if (selectedIds.includes(row.detailId)) {
      setSelectedIds((current) =>
        current.filter((id) => id !== row.detailId)
      );
      return;
    }

    if (
      selectedOriginalSo &&
      Number(selectedOriginalSo) !== Number(row.originalSanctionOrderNumber)
    ) {
      await Swal.fire({
        icon: "warning",
        title: "Different Sanction Order",
        text: "Please select failed beneficiaries from only one original sanction order at a time.",
        confirmButtonColor: PINK,
      });
      return;
    }

    setSelectedIds((current) => [...current, row.detailId]);
  };

  const tableData = useMemo(
    () =>
      paginatedRows.map((row, index) => ({
        sno: page * size + index + 1,
        detailId: row.detailId,
        select: row.detailId,
        originalSo: row.originalSanctionOrderNumber || "-",
        portalReference: row.portalReferenceNo || "-",
        memberCode: row.shgMemberCode || row.beneficiaryId || "-",
        memberName: row.shgMemberName || "-",
        accountNumber: row.maskedAccountNumber || "-",
        ifscCode: row.ifscCode || "-",
        orderNo: row.orderNo || "-",
        productName: row.productName || "-",
        amount: formatAmount(row.amount),
        status: <Badge bg="danger">FAILED</Badge>,
        failureReason: row.failureReason || "Payment failed at UniPay",
        isSelected: selectedIds.includes(row.detailId),
        original: row,
      })),
    [paginatedRows, page, selectedIds]
  );

  const columns = useMemo(
    () => [
      {
        header: "Select",
        accessor: "select",
        render: (row) => (
          <input
            type="checkbox"
            checked={selectedIds.includes(row.detailId)}
            onChange={() => handleSelect(row.original)}
            disabled={isViewOnlyUser}
            style={{
              width: 18,
              height: 18,
              accentColor: PINK,
              cursor: isViewOnlyUser ? "not-allowed" : "pointer",
            }}
          />
        ),
      },
      { header: "S.No", accessor: "sno" },
      { header: "Original SO No", accessor: "originalSo" },
      { header: "Portal Reference No", accessor: "portalReference" },
      { header: "Member Code", accessor: "memberCode" },
      { header: "Member Name", accessor: "memberName" },
      { header: "Account No", accessor: "accountNumber" },
      { header: "IFSC", accessor: "ifscCode" },
      { header: "Order No", accessor: "orderNo" },
      { header: "Product", accessor: "productName" },
      { header: "Amount", accessor: "amount" },
      { header: "Status", accessor: "status" },
      {
        header: "Failure Reason",
        accessor: "failureReason",
        render: (row) => (
          <span style={{ color: "#dc3545", fontWeight: 600 }}>
            {row.failureReason}
          </span>
        ),
      },
    ],
    [selectedIds, isViewOnlyUser]
  );

  const createRetry = async () => {
    if (!selectedOriginalSo || selectedIds.length === 0) {
      await Swal.fire({
        icon: "warning",
        title: "No Selection",
        text: "Please select at least one failed beneficiary.",
        confirmButtonColor: PINK,
      });
      return;
    }

    const confirmation = await Swal.fire({
      icon: "question",
      title: "Create Retry Sanction Order?",
      html: `
        <div style="text-align:left; font-size:14px;">
          <p><b>Original SO Number:</b> ${selectedOriginalSo}</p>
          <p><b>Selected Beneficiaries:</b> ${selectionSummary.selectedRows}</p>
          <p><b>Total Amount:</b> ₹ ${formatAmount(
            selectionSummary.totalAmount
          )}</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Yes, Create",
      cancelButtonText: "Cancel",
      confirmButtonColor: PINK,
      cancelButtonColor: "#6c757d",
    });

    if (!confirmation.isConfirmed) return;

    let result = null;
    let requestError = null;

    setSubmitting(true);

    try {
    const retryPayload = {
  originalSanctionOrderNumber: Number(selectedOriginalSo),
  detailIds: selectedIds.map((id) => Number(id)),
};

console.log("CREATE RETRY SO PAYLOAD:", retryPayload);

result = await createRetrySanctionOrder(retryPayload);
    } catch (error) {
      console.error("Retry sanction order creation failed:", error);
      requestError = error;
    } finally {
      // API complete hote hi loader stop kar do.
      setSubmitting(false);
    }

    // Swal open karne se pehle loader removal browser me paint hone do.
    await waitForNextPaint();

    if (requestError) {
      await Swal.fire({
        icon: "error",
        title: "Retry Failed",
        text: extractMessage(
          requestError,
          "Retry sanction order could not be created."
        ),
        confirmButtonColor: PINK,
      });
      return;
    }

    await Swal.fire({
      icon: "success",
      title: "Retry SO Created",
      html: `
        <div style="text-align:left; font-size:14px;">
          <p><b>Original SO Number:</b> ${
            result?.originalSanctionOrderNumber || selectedOriginalSo
          }</p>
          <p><b>New Retry SO Number:</b> ${
            result?.retrySanctionOrderNumber || "-"
          }</p>
          <p><b>Total Beneficiaries:</b> ${
            result?.beneficiaryCount || selectionSummary.selectedRows
          }</p>
          <p><b>Total Amount:</b> ₹ ${formatAmount(
            result?.totalAmount || selectionSummary.totalAmount
          )}</p>
        </div>
      `,
      confirmButtonColor: PINK,
    });

    setSelectedIds([]);
    navigate("/admin/sanctionOrders");
  };

  return (
    <Container
      fluid
      className="p-4"
      style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
    >
      {submitting && (
        <div className="screen-loader">
          <div className="loader-content">
            <div className="spinner-border text-light" role="status"></div>
            <div className="mt-3 fw-semibold">
              Creating Retry Sanction Order...
            </div>
          </div>
        </div>
      )}

      <h3 className="mb-3" style={{ color: PINK, fontWeight: "bold" }}>
        Retry Failed Payments
      </h3>

      <Row className="mb-3 align-items-end">
        <Col md={4}>
          <Form.Label>Search</Form.Label>
          <InputGroup>
            <Form.Control
              placeholder="Search SO / Member / Order / Failure Reason..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              style={{ borderColor: PINK }}
            />
          </InputGroup>
        </Col>

        <Col md={4} className="mt-2 d-flex gap-2">
          <Button
            variant="outline-danger"
            onClick={() => {
              setSearch("");
              setPage(0);
            }}
          >
            Clear
          </Button>

          <Button
            style={{ backgroundColor: PINK, borderColor: PINK }}
            onClick={loadRows}
            disabled={loading || submitting}
          >
            Refresh
          </Button>
        </Col>
      </Row>

      <div
        className="mb-3 p-3 rounded"
        style={{ backgroundColor: "#ffffff", borderLeft: `4px solid ${PINK}` }}
      >
        <span className="fw-semibold" style={{ color: PINK }}>
          Note:
        </span>{" "}
        Only UniPay failed records are shown. Failed
        beneficiaries from one original sanction order can be selected at a
        time.
      </div>

      <DataTable
        config={{
          columns,
          data: tableData,
          loading,
          pageSize: size,
          currentPage: page + 1,
          totalRecords: filteredRows.length,
          setCurrentPage: (selectedPage) => setPage(selectedPage - 1),
          disablePageSize: true,
          disableSearch: true,
          rowClassName: (row) => (row.isSelected ? "selected-row" : ""),
        }}
      />

      <Row className="mt-3 align-items-center">
        <Col className="text-start fw-semibold" style={{ color: PINK }}>
          Original SO: {selectedOriginalSo || "-"} | Selected:{" "}
          {selectionSummary.selectedRows} | Amount: ₹{" "}
          {formatAmount(selectionSummary.totalAmount)}
        </Col>

        <Col className="text-end">
          <Button
            style={{
              backgroundColor: PINK,
              borderColor: PINK,
              padding: "8px 25px",
              fontWeight: 600,
            }}
            disabled={!selectedIds.length || submitting || isViewOnlyUser}
            onClick={createRetry}
          >
            {submitting ? "Creating..." : "Create Retry Sanction Order"}
          </Button>
        </Col>
      </Row>

      <style>{`
        .selected-row {
          background-color: #ffe3ef !important;
          border-left: 4px solid ${PINK};
        }
        .screen-loader {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(133, 119, 119, 0.5);
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }
        .loader-content {
          text-align: center;
          font-size: 18px;
        }
      `}</style>
    </Container>
  );
}