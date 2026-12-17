import React, { useCallback, useMemo, useEffect, useState, useRef } from "react";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";
import { Modal, Button } from "react-bootstrap";
import { fetchFinancialYears } from "../../../services/shgRegistrationReportService";
import {
  fetchOrderSummaryReport,
  fetchAllOrderSummaryForExport,
  orderStatusList,
} from "../../../services/orderSummaryReportService";

/** ---------------- Map API → Table Row ---------------- */
// const mapApiItemToRow = (item) => ({
//   orderId: item.orderNumber,
//   orderDate: item.orderDate,
//   customerName: item.customerName,
//   productName: item.productName,
//   quantity: item.quantity,
//   orderAmount: item.orderAmount,
//   paymentMode: item.paymentMode || "-",
//   orderStatus: item.orderStatus,
//   refundStatus: item.refundStatus || "-",
//   cancelReason: item.cancelReason || "-",
//   totalRevenue: item.orderAmount ?? 0,
// });
const mapApiItemToRow = (item) => ({
  itemId: item.itemId,
  orderId: item.orderId,
  orderNumber: item.orderNumber,
  orderDate: item.orderDate,
  customerName: item.customerName,
  productName: item.productName,
  quantity: item.quantity,
  itemAmount: item.itemAmount,
  paymentMode: item.paymentMode,     // already formatted
  itemStatus: item.itemStatus,
  refundStatus: "-",
  cancelReason: item.cancelReason || "-",  // already normalized
  totalRevenue: item.itemAmount * item.quantity,
  otherReason: item.otherReason || "",
});
/** ==================================================== */

const OrderSummaryReport = () => {
  const firstRun = useRef(true);
const [financialYears, setFinancialYears] = useState([]);
  /** ---------------- Filters ---------------- */
  const [filterFy, setFilterFy] = useState(""); // Financial Year (numeric id)

  useEffect(() => {
    const loadFy = async () => {
      const fyList = await fetchFinancialYears();
      setFinancialYears(fyList);
      // Do not auto-select — avoids double fetch (empty then fyId) on mount
    };
    loadFy();
  }, []);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterOrderId, setFilterOrderId] = useState("");
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState("");

  /** ---------------- Paginated API ---------------- */
  const fetchOrderSummaryApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const res = await fetchOrderSummaryReport({
        page: page - 1,
        size: pageSize,
        sortField,
        sortOrder,
        orderStatus: filterStatus,
        orderId: filterOrderId,
        orderNumber: search,
        fyId: filterFy, // <-- pass fyId to service
      });

      return {
        data: res.list.map(mapApiItemToRow),
        totalRecords: res.totalRecords,
      };
    },
    [filterStatus, filterOrderId, filterFy] // <-- include filterFy
  );

  /** ---------------- Export API ---------------- */
  const fetchFullExportApi = useCallback(async () => {
    const res = await fetchAllOrderSummaryForExport({
      orderStatus: filterStatus,
      orderId: filterOrderId,
      fyId: filterFy, // <-- include fyId for export
    });

    return res.map(mapApiItemToRow);
  }, [filterStatus, filterOrderId, filterFy]);

  /** ---------------- Table Hook ---------------- */
  const {
    data,
    search,
    setSearch,
    sortField,
    sortOrder,
    handleSort,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    totalRecords,
    loading,
    error,
    fetchFullData,
  } = usePaginatedData(fetchOrderSummaryApi, "orderNumber", fetchFullExportApi);

  /** ---------------- Reset page on filter change ---------------- */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setCurrentPage(1);
  }, [filterFy, filterStatus, filterOrderId, setCurrentPage]);

  /** ---------------- Columns ---------------- */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "Item ID", accessor: "itemId", sortable: true },
      { header: "Order No.", accessor: "orderNumber", sortable: true },
      { header: "Order Date", accessor: "orderDate" },
      { header: "Customer Name", accessor: "customerName", sortable: true },
      { header: "Product Name", accessor: "productName" },
      { header: "Quantity", accessor: "quantity" },
      { header: "Item Amount", accessor: "itemAmount" },
      { header: "Payment Mode", accessor: "paymentMode" },
      { header: "Item Status", accessor: "itemStatus" },
      { header: "Refund Status", accessor: "refundStatus" },
      {
        header: "Cancellation / Return Reason",
        render: (row) => {
          if (row.cancelReason === "Other" && row.otherReason) {
            return (
              <span
                style={{
                  color: "#e91e63",
                  cursor: "pointer",
                  fontWeight: "600",
                 
                }}
                onClick={() => {
                  setSelectedReason(row.otherReason);
                  setShowReasonModal(true);
                }}
              >
                Other
              </span>
            );
          }

          return row.cancelReason;
        },
      },

      { header: "Total Revenue", accessor: "totalRevenue" },
    ],
    [currentPage, pageSize]
  );

  /** ---------------- Export Mapping ---------------- */
  const exportMapping = [
    { label: "Item ID", key: "itemId" },
    { label: "Order ID", key: "orderId" },
    { label: "Order No.", key: "orderNumber" },
    { label: "Order Date", key: "orderDate" },
    { label: "Customer Name", key: "customerName" },
    { label: "Product Name", key: "productName" },
    { label: "Quantity", key: "quantity" },
    { label: "Item Amount", key: "itemAmount" },
    { label: "Payment Mode", key: "paymentMode" },
    { label: "Item Status", key: "itemStatus" },
    { label: "Refund Status", key: "refundStatus" },
    { label: "Cancellation / Return Reason", key: "cancelReason" },
    { label: "Total Revenue", key: "totalRevenue" },
  ];

  /** ---------------- Filters Config ---------------- */
  const filterConfig = useMemo(
    () => ({
      fy: {
        label: "Financial Year",
        type: "dropdown",
        options: financialYears,// you can make this dynamic later
        value: filterFy,
        onChange: setFilterFy, // reloads report on change
      },
      status: {
        label: "Order Status",
        type: "dropdown",
        options: orderStatusList.map((s) => ({
          label: s.name,
          value: s.id,
        })),
        value: filterStatus,
        onChange: setFilterStatus,
      },
      // orderId filter removed as per original
    }),
    [financialYears, filterFy, filterStatus]
  );

  /** ---------------- UI ---------------- */
  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Order Summary Report" />

      <DataTable
        config={{
          columns,
          data: data || [],
          search,
          setSearch,
          sortField,
          sortOrder,
          handleSort,
          pageSize,
          setPageSize,
          currentPage,
          setCurrentPage,
          totalRecords,
          loading,
          error,
          fetchFullData,
          filters: filterConfig,
          filterableColumns: ["fy", "status", "orderId"],
          onUpdate: null,
        }}
        export={{
          fileName: "Order_Summary_Report",
          mapping: exportMapping,
          fetchFullData,
        }}
      />
      <Modal
        show={showReasonModal}
        onHide={() => setShowReasonModal(false)}
        centered
      >
        <Modal.Header closeButton className="bg-light">
          <Modal.Title style={{ color: "#e91e63", fontWeight: 600 }}>
          Reason
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div
            style={{
              background: "#fff0f6",
              padding: "15px",
              borderRadius: "8px",
              fontSize: "14px",
            }}
          >
            {selectedReason}
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => setShowReasonModal(false)}
          >
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default OrderSummaryReport;
