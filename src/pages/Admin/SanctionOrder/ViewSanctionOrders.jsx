import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Table,
  Spinner,
  Badge,
  Container,
  Row,
  Col,
  Form,
  InputGroup,
  Button,
} from "react-bootstrap";
import Swal from "sweetalert2";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import {
  fetchSanctionOrders,
  getSanctionOrderMemberDetailBySONumber,
  pushToUnipay,
  buildSsoRedirectUrl,
  syncStatusFromUnipay,
} from "../../../services/sanctionOrderService";

export default function ViewSanctionOrders() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const size = 10;

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [memberLoading, setMemberLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [selectedSONumber, setSelectedSONumber] = useState(null);

  const [actionLoadingMap, setActionLoadingMap] = useState({});

  const setRowLoading = (sanctionOrderNumber, key, value) => {
    setActionLoadingMap((prev) => ({
      ...prev,
      [sanctionOrderNumber]: {
        ...(prev[sanctionOrderNumber] || {}),
        [key]: value,
      },
    }));
  };

  const isRowLoading = (sanctionOrderNumber, key) =>
    !!actionLoadingMap?.[sanctionOrderNumber]?.[key];

  const fetchList = async () => {
    setLoading(true);
    try {
      const resp = await fetchSanctionOrders();
      setRows(Array.isArray(resp?.data) ? resp.data : []);
    } catch (err) {
      console.error(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async (sanctionOrderNumber) => {
    setSelectedSONumber(sanctionOrderNumber);
    setShowModal(true);
    setMemberLoading(true);
    try {
      const resp = await getSanctionOrderMemberDetailBySONumber(
        sanctionOrderNumber
      );
      setMembers(Array.isArray(resp?.data) ? resp.data : []);
    } catch (err) {
      console.error(err);
      setMembers([]);
    } finally {
      setMemberLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const normalizeStatus = (value) =>
    String(value || "").trim().toUpperCase();

  const formatAmount = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDateTime = (value) => {
    if (!value) return "-";
    try {
      return new Date(value).toLocaleString("en-GB");
    } catch {
      return value;
    }
  };

  const statusBadge = (value) => {
    const normalized = normalizeStatus(value);

    if (["SUCCESS", "DONE", "COMPLETED", "PAID"].includes(normalized)) {
      return <Badge bg="success">{value || "SUCCESS"}</Badge>;
    }

    if (["FAILED", "ERROR", "REJECTED"].includes(normalized)) {
      return <Badge bg="danger">{value || "FAILED"}</Badge>;
    }

    if (
      [
        "PENDING",
        "CREATED",
        "NOT_PUSHED",
        "PUSH_PENDING",
        "IN_PROGRESS",
        "AWAITING_SIGNATORY_ACTION",
      ].includes(normalized)
    ) {
      return (
        <Badge bg="warning" text="dark">
          {value || "PENDING"}
        </Badge>
      );
    }

    return <Badge bg="secondary">{value || "-"}</Badge>;
  };

  const getPaymentStatusLabel = (member) => {
    if (member?.paymentStatusId === 120) return "SUCCESS";
    if (member?.paymentStatusId === 110) return "FAILED";
    return member?.paymentStatus || "PENDING";
  };

  const canPush = (row) => {
    const pushStatus = normalizeStatus(row?.pushStatus);
    return !["SUCCESS", "PUSHED"].includes(pushStatus);
  };

  const canOpenPaymentPage = (row) => {
    const pushStatus = normalizeStatus(row?.pushStatus);
    return ["SUCCESS", "PUSHED"].includes(pushStatus);
  };

  const canSyncStatus = (row) => {
    const pushStatus = normalizeStatus(row?.pushStatus);
    return ["SUCCESS", "PUSHED"].includes(pushStatus);
  };

  const handlePushToUnipay = async (row) => {
    const sanctionOrderNumber = row?.sanctionOrderNumber;
    if (!sanctionOrderNumber) return;

    const confirm = await Swal.fire({
      icon: "question",
      title: "Push to UniPay",
      html: `
        <div style="text-align:left; font-size:14px;">
          <p><b>Sanction Order No:</b> ${sanctionOrderNumber}</p>
          <p><b>Total Members:</b> ${row?.totalMembers || 0}</p>
          <p><b>Total Amount:</b> ₹ ${formatAmount(row?.totalAmount)}</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Yes, Push",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d63384",
      cancelButtonColor: "#6c757d",
    });

    if (!confirm.isConfirmed) return;

    try {
      setRowLoading(sanctionOrderNumber, "push", true);

      const resp = await pushToUnipay(row.sanctionOrderNumber);
      const data = resp?.data;

      if (data?.success) {
        await Swal.fire({
          icon: "success",
          title: "Push Successful",
          text: data?.message || "Sanction order pushed to UniPay successfully.",
          confirmButtonColor: "#d63384",
        });
        await fetchList();
        return;
      }

      await Swal.fire({
        icon: "error",
        title: "Push Failed",
        text: data?.message || "Unable to push sanction order to UniPay.",
        confirmButtonColor: "#d63384",
      });
    } catch (err) {
      console.error(err);
      await Swal.fire({
        icon: "error",
        title: "Error",
        text:
          err?.response?.data?.message ||
          "Unable to push sanction order to UniPay.",
        confirmButtonColor: "#d63384",
      });
    } finally {
      setRowLoading(sanctionOrderNumber, "push", false);
    }
  };

  const handleGoToPaymentPage = async (row) => {
    const sanctionOrderNumber = row?.sanctionOrderNumber;
    if (!sanctionOrderNumber) return;

    try {
      setRowLoading(sanctionOrderNumber, "sso", true);

      const resp = await buildSsoRedirectUrl(row.sanctionOrderNumber);
      const redirectUrl = resp?.data?.redirectUrl;

      if (!redirectUrl) {
        throw new Error("Redirect URL not received from server");
      }

      window.open(redirectUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error(err);
      await Swal.fire({
        icon: "error",
        title: "Error",
        text:
          err?.response?.data?.message ||
          "Unable to open UniPay payment page.",
        confirmButtonColor: "#d63384",
      });
    } finally {
      setRowLoading(sanctionOrderNumber, "sso", false);
    }
  };

  const handleSyncStatus = async (row) => {
    const sanctionOrderNumber = row?.sanctionOrderNumber;
    if (!sanctionOrderNumber) return;

    try {
      setRowLoading(sanctionOrderNumber, "sync", true);

      const resp = await syncStatusFromUnipay(row.sanctionOrderNumber);
      const data = resp?.data;

      await Swal.fire({
        icon: "success",
        title: "Status Synced",
        html: `
          <div style="text-align:left; font-size:14px;">
            <p><b>Sanction Order No:</b> ${sanctionOrderNumber}</p>
            <p><b>Sanction Status:</b> ${data?.sanctionStatus || "-"}</p>
            <p><b>Total Beneficiaries:</b> ${data?.totalBeneficiaries || 0}</p>
            <p><b>Success Count:</b> ${data?.successCount || 0}</p>
            <p><b>Failed Count:</b> ${data?.failedCount || 0}</p>
          </div>
        `,
        confirmButtonColor: "#d63384",
      });

      await fetchList();
      await fetchMembers(sanctionOrderNumber);
    } catch (err) {
      console.error(err);
      await Swal.fire({
        icon: "error",
        title: "Error",
        text:
          err?.response?.data?.message ||
          "Unable to sync status from UniPay.",
        confirmButtonColor: "#d63384",
      });
    } finally {
      setRowLoading(sanctionOrderNumber, "sync", false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;
    const s = search.toLowerCase();

    return rows.filter((r) =>
      Object.values({
        sanctionNo: r.sanctionOrderNumber,
        orderItems: r.totalOrderItems,
        members: r.totalMembers,
        amount: r.totalAmount,
        localStatus: r.localStatus,
        pushStatus: r.pushStatus,
        paymentStatus: r.paymentStatus,
        createdBy: r.createdBy,
        createdAt: r.createdAt,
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
        sanctionNo: r.sanctionOrderNumber || "-",
        orderItems: r.totalOrderItems || 0,
        members: r.totalMembers || 0,
        amount: formatAmount(r.totalAmount),
        localStatus: statusBadge(r.localStatus),
        pushStatus: statusBadge(r.pushStatus),
        paymentStatus: statusBadge(r.paymentStatus),
        createdBy: r.createdBy || "-",
        date: formatDateTime(r.createdAt || r.dateCreated),
        viewMembers: (
          <Button
            size="sm"
            style={{ backgroundColor: "#d63384", borderColor: "#d63384" }}
            onClick={() => fetchMembers(r.sanctionOrderNumber)}
          >
            View Members
          </Button>
        ),
        action: (
          <div className="d-flex gap-2 flex-wrap">
            <Button
              size="sm"
              variant="warning"
              disabled={
                !canPush(r) || isRowLoading(r.sanctionOrderNumber, "push")
              }
              onClick={() => handlePushToUnipay(r)}
              title={
                canPush(r)
                  ? "Push sanction order to UniPay"
                  : "Already pushed to UniPay"
              }
            >
              {isRowLoading(r.sanctionOrderNumber, "push")
                ? "Pushing..."
                : "Push to UniPay"}
            </Button>

            <Button
              size="sm"
              variant="info"
              disabled={
                !canOpenPaymentPage(r) ||
                isRowLoading(r.sanctionOrderNumber, "sso")
              }
              onClick={() => handleGoToPaymentPage(r)}
              title={
                canOpenPaymentPage(r)
                  ? "Open UniPay payment page"
                  : "Push sanction order first"
              }
            >
              {isRowLoading(r.sanctionOrderNumber, "sso")
                ? "Opening..."
                : "Go to Payment Page"}
            </Button>

            <Button
              size="sm"
              variant="success"
              disabled={
                !canSyncStatus(r) || isRowLoading(r.sanctionOrderNumber, "sync")
              }
              onClick={() => handleSyncStatus(r)}
              title={
                canSyncStatus(r)
                  ? "Sync payment status from UniPay"
                  : "Push sanction order first"
              }
            >
              {isRowLoading(r.sanctionOrderNumber, "sync")
                ? "Syncing..."
                : "Sync Status"}
            </Button>
          </div>
        ),
      })),
    [paginatedRows, page, actionLoadingMap]
  );

  const columns = useMemo(
    () => [
      { header: "S.No", accessor: "sno" },
      { header: "Sanction Order No", accessor: "sanctionNo" },
      { header: "Order Items", accessor: "orderItems" },
      { header: "Total Members", accessor: "members" },
      { header: "Total Amount", accessor: "amount" },
      { header: "Local Status", accessor: "localStatus" },
      { header: "Push Status", accessor: "pushStatus" },
      { header: "Payment Status", accessor: "paymentStatus" },
      { header: "Created By", accessor: "createdBy" },
      { header: "Created At", accessor: "date" },
      { header: "View Members", accessor: "viewMembers" },
      { header: "Action", accessor: "action" },
    ],
    []
  );

  return (
    <Container
      fluid
      className="p-4"
      style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
    >
      <h3 className="mb-3" style={{ color: "#d63384", fontWeight: "bold" }}>
        View Sanction Orders
      </h3>

      <Row className="mb-3 align-items-end">
        <Col md={4}>
          <Form.Label>Search</Form.Label>
          <InputGroup>
            <Form.Control
              placeholder="Search Sanction / Status / User..."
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
            style={{ backgroundColor: "#d63384", borderColor: "#d63384" }}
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
          pageSize: size,
          currentPage: page + 1,
          totalRecords: filteredRows.length,
          setCurrentPage: (p) => setPage(p - 1),
          disablePageSize: true,
          disableSearch: true,
        }}
      />

      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="xl"
        centered
        dialogClassName="modal-95w"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            Sanction Order Member Details - {selectedSONumber}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {memberLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" style={{ color: "#d63384" }} />
            </div>
          ) : members.length ? (
            <Table bordered hover responsive>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Portal Ref No</th>
                  <th>Member Code</th>
                  <th>Name</th>
                  <th>Account No</th>
                  <th>IFSC</th>
                  <th>Amount</th>
                  <th>UniPay Ref No</th>
                  <th>Bank Txn No</th>
                  <th>Payment Status</th>
                  <th>Failure Reason</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m, i) => (
                  <tr key={`${m.portalReferenceNo || "row"}-${i}`}>
                    <td>{i + 1}</td>
                    <td>{m.portalReferenceNo || "-"}</td>
                    <td>{m.shgMemberCode || "-"}</td>
                    <td>{m.shgMemberName || "-"}</td>
                    <td>{m.accountNumber || "-"}</td>
                    <td>{m.ifscCode || "-"}</td>
                    <td>{formatAmount(m.individualAmount)}</td>
                    <td>{m.unipayReferenceNo || "-"}</td>
                    <td>{m.bankTransactionNo || "-"}</td>
                    <td>{statusBadge(getPaymentStatusLabel(m))}</td>
                    <td>{m.failureReason || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="text-center fw-semibold py-4">
              No member details found
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      <style>{`
        .modal-95w {
          max-width: 95% !important;
          width: 95% !important;
        }
      `}</style>
    </Container>
  );
}