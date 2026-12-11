import React, { useEffect, useMemo, useState } from "react";
import {
  Container,
  Row,
  Col,
  Form,
  InputGroup,
  Button,
  Modal,
  Table,
  Badge,
} from "react-bootstrap";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import {
  fetchShgPaymentDetails,
  createSanctionOrder,
} from "../../../services/shgPaymentService";
import { FaEye } from "react-icons/fa";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";

export default function ShgPaymentDetails() {
  const { user } = useAuth();
  const isViewOnlyUser = user?.userId === 3;


  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const size = 10;

  const [loading, setLoading] = useState(true);
  const [sanctionLoading, setSanctionLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [selectedRow, setSelectedRow] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  const navigate = useNavigate();

  const fetchList = async () => {
    setLoading(true);
    try {
      const resp = await fetchShgPaymentDetails();
      setRows(Array.isArray(resp?.data) ? resp.data : []);
    } catch (err) {
      console.error("Fetch failed:", err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const formatAmount = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const handleSelect = (row) => {
    if (!row?.eligibleForSanction || row?.sanctioned) return;

    setSelectedIds((prev) =>
      prev.includes(row.orderItemId)
        ? prev.filter((x) => x !== row.orderItemId)
        : [...prev, row.orderItemId]
    );
  };

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;

    const s = search.toLowerCase();
    return rows.filter((r) =>
      Object.values({
        orderNumber: r.orderNumber,
        paymentStatus: r.paymentStatus,
        product: r.productName,
        shgCode: r.shgGroupCode,
        shgName: r.shgGroupName,
        mobile: r.shgMobile,
        qty: r.quantity,
        amount: r.payableAmount,
        validation: Array.isArray(r.validationErrors)
          ? r.validationErrors.join(" ")
          : "",
      })
        .join(" ")
        .toLowerCase()
        .includes(s)
    );
  }, [rows, search]);

  const paginatedRows = useMemo(() => {
    const start = page * size;
    return filteredRows.slice(start, start + size);
  }, [filteredRows, page]);

  const tableData = useMemo(
    () =>
      paginatedRows.map((r, idx) => ({
        sno: page * size + idx + 1,
        orderItemId: r.orderItemId || 0,
        orderId: r.orderId || 0,
        orderNo: r.orderNumber || "-",
        date: r.orderDate ? new Date(r.orderDate).toLocaleString("en-GB") : "-",
        status: r.paymentStatus || "-",
        shgCode: r.shgGroupCode || "-",
        shgName: r.shgGroupName || "-",
        mobile: r.shgMobile || "-",
        product: r.productName || "-",
        qty: r.quantity || 0,
        rate: Number(r.priceMrp || 0).toLocaleString("en-IN"),
        payableAmount: formatAmount(r.payableAmount),
        memberCount: r.memberCount || 0,
        invalidMemberCount: r.invalidMemberCount || 0,
        validationMessage:
          Array.isArray(r.validationErrors) && r.validationErrors.length
            ? r.validationErrors.join(", ")
            : "Valid",
        sanctioned: !!r.sanctioned,
        eligibleForSanction: !!r.eligibleForSanction,
        isSelected: selectedIds.includes(r.orderItemId),
        original: r,
      })),
    [paginatedRows, page, selectedIds]
  );

  const selectionSummary = useMemo(() => {
    return rows.reduce(
      (acc, row) => {
        if (selectedIds.includes(row.orderItemId)) {
          acc.selectedRows += 1;
          acc.totalMembers += Number(row.memberCount || 0);
          acc.totalAmount += Number(row.payableAmount || 0);
        }
        return acc;
      },
      { selectedRows: 0, totalMembers: 0, totalAmount: 0 }
    );
  }, [rows, selectedIds]);

  const columns = useMemo(
    () => [
      {
        header: "Select",
        accessor: "select",
        render: (row) => {
          if (row.sanctioned) {
            return <Badge bg="success">Done</Badge>;
          }

          if (!row.eligibleForSanction) {
            return <Badge bg="danger">Invalid</Badge>;
          }

          return (
            <input
              type="checkbox"
              checked={selectedIds.includes(row.orderItemId)}
              onChange={() => handleSelect(row.original)}
                disabled={isViewOnlyUser}
              style={{
                width: 18,
                height: 18,
                accentColor: "#d63384",
                cursor: "pointer",
              }}
            />
          );
        },
      },
      { header: "S.No", accessor: "sno" },
      { header: "Item Id", accessor: "orderItemId" },
      { header: "Order No", accessor: "orderNo" },
      { header: "Order Date", accessor: "date" },
      { header: "SHG Code", accessor: "shgCode" },
      { header: "SHG Name", accessor: "shgName" },
      { header: "Product", accessor: "product" },
      { header: "Qty", accessor: "qty" },
      { header: "Rate", accessor: "rate" },
      { header: "Payable Amount", accessor: "payableAmount" },
      { header: "Members", accessor: "memberCount" },
      { header: "Invalid Members", accessor: "invalidMemberCount" },
      {
        header: "Validation",
        accessor: "validationMessage",
        render: (row) => (
          <span
            style={{
              color: row.eligibleForSanction ? "#198754" : "#dc3545",
              fontWeight: 600,
            }}
          >
            {row.validationMessage}
          </span>
        ),
      },
      {
        header: "View",
        accessor: "view",
        render: (row) => (
          <FaEye
            style={{ cursor: "pointer", color: "#d63384", fontSize: 18 }}
            title="View Bank Details"
            onClick={() => setSelectedRow(row.original)}
          />
        ),
      },
    ],
    [selectedIds]
  );

  const memberBankList = selectedRow?.memberBankDetailsDtoList || [];

  const createSanction = async () => {
    const invalidSelectedRows = rows.filter(
      (r) => selectedIds.includes(r.orderItemId) && (!r.eligibleForSanction || r.sanctioned)
    );

    if (!selectedIds.length) {
      await Swal.fire({
        icon: "warning",
        title: "No selection",
        text: "Please select at least one valid item.",
        confirmButtonColor: "#d63384",
      });
      return;
    }

    if (invalidSelectedRows.length) {
      await Swal.fire({
        icon: "warning",
        title: "Invalid selection",
        text:
          "One or more selected items are no longer eligible. Please refresh the page.",
        confirmButtonColor: "#d63384",
      });
      return;
    }

    const result = await Swal.fire({
      title: "Create sanction order?",
      html: `
        <div style="text-align:left; font-size:14px;">
          <p><b>Selected Items:</b> ${selectionSummary.selectedRows}</p>
          <p><b>Total Members:</b> ${selectionSummary.totalMembers}</p>
          <p><b>Total Amount:</b> ₹ ${formatAmount(selectionSummary.totalAmount)}</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#d63384",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, Create",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setSanctionLoading(true);

      const resp = await createSanctionOrder(selectedIds);
      const data = resp?.data;

      console.log("FULL RESPONSE:", resp);
      console.log("DATA:", resp?.data);

      if (data?.success) {
        setSanctionLoading(false);
        await Swal.fire({
          icon: "success",
          title: "Success",
          html: `
            <div style="text-align:left; font-size:14px;">
              <p><b>Sanction Order No:</b> ${data.sanctionOrderNumber}</p>
              <p><b>Total Members:</b> ${data.membersCount || 0}</p>
              <p><b>Total Amount:</b> ₹ ${formatAmount(data.totalAmount)}</p>
            </div>
          `,
          confirmButtonColor: "#d63384",
        });

        ;

        setSelectedIds([]);
        navigate("/admin/sanctionOrders");
       // await fetchList();

       
        return;
      }

      await Swal.fire({
        icon: "error",
        title: "Failed",
        text: data?.message || "Failed to create sanction order.",
        confirmButtonColor: "#d63384",
      });
    } catch (err) {
      console.error(err);
      await Swal.fire({
        icon: "error",
        title: "Error",
        text:
          err?.response?.data?.message ||
          err?.response?.data ||
          "Server error occurred.",
        confirmButtonColor: "#d63384",
      });
    } finally {
      setSanctionLoading(false);
    }
  };

  return (
    <Container
      fluid
      className="p-4"
      style={{ background: "#fff0f6", minHeight: "100vh" }}
    >
      {sanctionLoading && (
        <div className="screen-loader">
          <div className="loader-content">
            <div className="spinner-border text-light" role="status"></div>
            <div className="mt-3 fw-semibold">Creating Sanction Order...</div>
          </div>
        </div>
      )}

      <h3 className="mb-3" style={{ color: "#d63384", fontWeight: "bold" }}>
        SHG Payment Details
      </h3>

      <Row className="mb-3 align-items-end">
        <Col md={4}>
          <Form.Label>Search</Form.Label>
          <InputGroup>
            <Form.Control
              placeholder="Search Order / Product / SHG / Validation..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              style={{ borderColor: "#d63384" }}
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
            style={{ background: "#d63384", border: "none" }}
            onClick={fetchList}
          >
            Refresh
          </Button>
        </Col>
      </Row>

      <DataTable
        config={{
          columns,
          data: tableData,
          loading,
          search,
          setSearch,
          pageSize: size,
          currentPage: page + 1,
          totalRecords: filteredRows.length,
          setCurrentPage: (p) => setPage(p - 1),
          disablePageSize: true,
          rowClassName: (row) =>
            row.isSelected
              ? "selected-row"
              : row.eligibleForSanction
                ? ""
                : "invalid-row",
        }}
      />

      <Row className="mt-3 align-items-center">
        <Col className="text-start fw-semibold" style={{ color: "#d63384" }}>
          Selected: {selectionSummary.selectedRows} | Members:{" "}
          {selectionSummary.totalMembers} | Amount: ₹{" "}
          {formatAmount(selectionSummary.totalAmount)}
        </Col>
        <Col className="text-end">
          <Button
            style={{
              background: "#d63384",
              border: "none",
              padding: "8px 25px",
              fontWeight: 600,
            }}
            disabled={!selectedIds.length || sanctionLoading  || isViewOnlyUser}
            onClick={createSanction}
          >
            {sanctionLoading ? "Creating..." : "Create Sanction"}
          </Button>
        </Col>
      </Row>

      <Modal
        show={!!selectedRow}
        onHide={() => setSelectedRow(null)}
        size="xl"
        centered
        dialogClassName="modal-95w"
      >
        <Modal.Header closeButton>
          <Modal.Title>SHG Member Bank Details</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {!!selectedRow?.validationErrors?.length && (
            <div
              className="mb-3 p-2 rounded"
              style={{ background: "#ffe3e3", color: "#842029" }}
            >
              <b>Item Validation:</b> {selectedRow.validationErrors.join(", ")}
            </div>
          )}

          {memberBankList.length ? (
            <Table bordered hover responsive>
              <thead>
                <tr>
                  <th>Member Code</th>
                  <th>Name</th>
                  <th>Account No</th>
                  <th>Bank</th>
                  <th>Branch</th>
                  <th>IFSC</th>
                  <th>Mobile</th>
                  <th>Status</th>
                  <th>Validation</th>
                </tr>
              </thead>
              <tbody>
                {memberBankList.map((m, i) => (
                  <tr key={`${m.shgMemberCode || "member"}-${i}`} className={m.valid ? "" : "invalid-row"}>
                    <td>{m.shgMemberCode || "-"}</td>
                    <td>{m.memberName || "-"}</td>
                    <td>{m.accountNumber || "-"}</td>
                    <td>{m.bankName || "-"}</td>
                    <td>{m.branchName || "-"}</td>
                    <td>{m.ifscCode || "-"}</td>
                    <td>{m.mobileNo || "-"}</td>
                    <td>
                      <Badge bg={m.valid ? "success" : "danger"}>
                        {m.valid ? "Valid" : "Invalid"}
                      </Badge>
                    </td>
                    <td>
                      {Array.isArray(m.validationErrors) &&
                        m.validationErrors.length
                        ? m.validationErrors.join(", ")
                        : "OK"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="text-center fw-semibold py-4">
              No bank details found
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={() => setSelectedRow(null)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      <style>{`
        .modal-95w {
          max-width: 95% !important;
          width: 95% !important;
        }
        .selected-row {
          background-color: #ffe3ef !important;
          border-left: 4px solid #d63384;
        }
        .invalid-row {
          background-color: #fff5f5 !important;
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