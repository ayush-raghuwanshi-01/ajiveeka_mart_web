import React, {
  useCallback,
  useMemo,
  useEffect,
  useState,
  useRef,
} from "react";
import { useDispatch } from "react-redux";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";

import {
  fetchPurchaseProductList,
  fetchAllPurchaseRequestsForExport,
} from "../../../features/purchaseRequest/purchaseRequestSlice";

import { fetchDistrictDemography } from "../../../features/department/departmentSlice";
import UpdateOrderItemStatusModal from "../../../components/Modal/UpdateOrderItemStatusModal";
import api from "../../../services/api";
import { API_BASE } from "../../../services/inventoryService";

 const formatDate = (dateStr) => {
    if (!dateStr) return "NA";

    const date = new Date(dateStr);

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };
/** ---------------------------------------
 * Map Order Response → Flat Table Rows
 * -------------------------------------- */
const mapOrdersToRows = (orders = []) => {
  const rows = [];

  orders.forEach((order) => {
    const {
      orderId,
      orderNumber,
      orderDate,
      userId,
      sellerId,
      warehouseId,
      paymentStatus,
      orderStatus,
      subtotalAmount,
      discountAmount,
      shippingAmount,
      taxAmount,
      totalAmount,
      isCancelled,
      cancelledReason,
    } = order;

    // If order has no items
    if (!order.items || order.items.length === 0) {
      rows.push({
        orderId,
        orderNumber,
        orderDate : formatDate(orderDate),
        userId,
        sellerId,
        warehouseId,
        paymentStatus,
        orderStatus: orderStatus?.statusName || "—",

        itemSerial: "",
        productName: "—",
        quantity: "—",
        unitPrice: "—",
        itemStatus: "—",
        itemTotalPrice: "—",

        subtotalAmount,
        discountAmount,
        shippingAmount,
        taxAmount,
        totalAmount,
        isCancelled: isCancelled ? "Yes" : "No",
        cancelledReason: cancelledReason || "—",

        __raw: order,
      });
      return;
    }

    // Order has items
    order.items.forEach((item, index) => {
      rows.push({
        orderId,
        orderNumber,
        orderDate : formatDate(orderDate),
        userId,
        sellerId,
        warehouseId,
        paymentStatus,
        orderStatus: orderStatus?.statusName || "—",

        itemSerial: index + 1,
        orderItemId: item.orderItemId,
        productId: item.productId,
        productVariantId: item.productVariantId,
        productName: item.productName,
        batchNo: item.batchNo,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        gstRate: item.gstRate,
        itemTax: item.taxAmount,
        itemStatus: item.itemStatus?.statusName || "—",
        itemTotalPrice: item.totalPrice,

        subtotalAmount,
        discountAmount,
        shippingAmount,
        taxAmount,
        totalAmount,
        isCancelled: isCancelled ? "Yes" : "No",
     cancelledReason: item.cancellationReasonText || "—",

        __raw: { order, item },
      });
    });
  });

  return rows;
};

const PurchaseProductList = () => {
  const dispatch = useDispatch();

  /** Filters */
  const [districtList, setDistrictList] = useState([]);
  const [filterDistrict, setFilterDistrict] = useState("");
  const [filterOrderStatus, setFilterOrderStatus] = useState(""); //order status
  const [filterItemStatus, setFilterItemStatus] = useState(""); //item delivery status

  const [refreshFlag, setRefreshFlag] = useState(0);
  const firstRun = useRef(true);

  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  const handleUpdateClick = (row) => {
    setSelectedRow(row); // store clicked row
    setShowUpdateModal(true); // open modal
  };

  const handleModalClose = () => {
    setShowUpdateModal(false);
    setSelectedRow(null);
  };

  /** Load District dropdown */
  useEffect(() => {
    const loadDistricts = async () => {
      try {
        const res = await dispatch(fetchDistrictDemography()).unwrap();
        setDistrictList(
          (res || []).map((d) => ({
            label: d.demoGraphyNameEnglish,
            value: d.demoGraphyId,
          })),
        );
      } catch (err) {
        console.error("Failed to load districts:", err);
      }
    };
    loadDistricts();
  }, [dispatch]);

  /** Server-side paginated API */
  const fetchProductApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const response = await dispatch(
        fetchPurchaseProductList({
          search,
          sortField,
          sortOrder,
          page,
          pageSize,
          orderStatus: filterOrderStatus || "",
          itemStatus: filterItemStatus || "",
        }),
      ).unwrap();

      return {
        data: mapOrdersToRows(response.data),
        totalRecords: response.totalRecords,
      };
    },
    [dispatch, filterOrderStatus, filterItemStatus],
  );

  /** Export Full Data */
  const fetchFullExportApi = useCallback(async () => {
    try {
      const res = await dispatch(
        fetchAllPurchaseRequestsForExport({
          orderStatus: filterOrderStatus || "",
          itemStatus: filterItemStatus || "",
        }),
      ).unwrap();

      return mapOrdersToRows(res);
    } catch (err) {
      console.error("Export fetch failed:", err);
      return [];
    }
  }, [dispatch, filterOrderStatus, filterItemStatus]);

  /** Universal Table Hook */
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
    setFilters,
  } = usePaginatedData(fetchProductApi, "orderId", fetchFullExportApi, {
    initialPageSize: 10,
  });

  /** Refresh table on filter change */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setFilters((prev) => ({ ...prev, refreshFlag }));
  }, [refreshFlag, setFilters]);

  /** Table Columns */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },

     // { header: "ORDER ID", accessor: "orderId" },
        { header: "ORDER NUMBER", accessor: "orderNumber" },
     { header: "ORDER ITEM ID", accessor: "orderItemId" }, 

     // { header: "USER ID", accessor: "userId" },

      { header: "ORDER DATE", accessor: "orderDate" },
      { header: "ORDER STATUS", accessor: "orderStatus" },
      { header: "PAYMENT STATUS", accessor: "paymentStatus" },

      { header: "ITEM NO", accessor: "itemSerial" },
      { header: "PRODUCT NAME", accessor: "productName" },
      { header: "BATCH NO", accessor: "batchNo" },
      { header: "QUANTITY", accessor: "quantity" },
      { header: "UNIT PRICE", accessor: "unitPrice" },
      { header: "GST %", accessor: "gstRate" },
      { header: "ITEM TAX", accessor: "itemTax" },
      { header: "DELIVERY STATUS", accessor: "itemStatus" },
      { header: "ITEM TOTAL", accessor: "itemTotalPrice" },

      { header: "SUBTOTAL", accessor: "subtotalAmount" },
      { header: "DISCOUNT", accessor: "discountAmount" },
      { header: "SHIPPING", accessor: "shippingAmount" },
      { header: "TAX", accessor: "taxAmount" },
      { header: "ORDER TOTAL", accessor: "totalAmount" },

      { header: "CANCELLED", accessor: "isCancelled" },
      { header: "CANCEL REASON", accessor: "cancelledReason" },
      {
        header: "ACTION",
        accessor: "action",
        // render: (row) =>
        //   row.orderStatus === "confirmed" && row.itemStatus !== "delivered" ? (
        //     <button
        //       className="btn btn-sm btn-primary"
        //       onClick={() => handleUpdateClick(row)}
        //     >
        //       Update
        //     </button>
        //   ) : (
        //     <span className="text-muted">-</span>
        //   ),
        render: (row) => {
  const itemStatus = row.itemStatus?.toLowerCase();

  const canUpdate =
    itemStatus &&
    itemStatus == "confirmed";

  return canUpdate ? (
    <button
              className="btn btn-sm btn-primary"
               onClick={() => handleUpdateClick(row)}
             >
      Update
    </button>
  ) : (
    <span className="text-muted">-</span>
  );
}

      },
    ],
    [currentPage, pageSize],
  );

  /** Export Mapping */
  const exportMapping = [
    { label: "Order ID", key: "orderId" },
     { label: "Order Number", key: "orderNumber" },
    { label: "Order Item ID", key: "orderItemId" },
   
   // { label: "User ID", key: "userId" },
    { label: "Order Date", key: "orderDate" },
    { label: "Order Status", key: "orderStatus" },
    { label: "Payment Status", key: "paymentStatus" },
    { label: "Item No", key: "itemSerial" },
    { label: "Product Name", key: "productName" },
    { label: "Batch No", key: "batchNo" },
    { label: "Quantity", key: "quantity" },
    { label: "Unit Price", key: "unitPrice" },
    { label: "GST %", key: "gstRate" },
    { label: "Item Tax", key: "itemTax" },
    { label: "Item Total", key: "itemTotalPrice" },
    { label: "Order Total", key: "totalAmount" },
    { label: "Cancelled", key: "isCancelled" },
    { label: "Cancel Reason", key: "cancelledReason" },
  ];

  /** Filters */
  const filterConfig = useMemo(
    () => ({
      // district: {
      //   label: "District",
      //   type: "dropdown",
      //   options: [{ label: "All", value: "" }, ...districtList],
      //   value: filterDistrict,
      //   onChange: setFilterDistrict,
      // },
      orderStatus: {
        label: "Order Status",
        type: "dropdown",
        options: [
          { label: "Pending", value: "1" },
          { label: "Confirmed", value: "2" },
          { label: "Processing", value: "3" },
          { label: "Shipped", value: "4" },
          { label: "Delivered", value: "5" },

          { label: "Cancelled", value: "6" },
          { label: "Returned", value: "7" },
          { label: "Refund Request Raised", value: "8" },
          { label: "Refund Completed", value: "9" },
          { label: "Payment Failed", value: "10" },
          { label: "Partially Cancelled", value: "11" },
        ],
        value: filterOrderStatus,
        onChange: setFilterOrderStatus,
      },
      itemStatus: {
        label: "Delivery Status",
        type: "dropdown",
        options: [
          { label: "Pending", value: "1" },
          { label: "Confirmed", value: "2" },
          { label: "Processing", value: "3" },
          { label: "Shipped", value: "4" },
          { label: "In Transit", value: "5" },
          { label: "Delivered", value: "6" },
          { label: "Failed", value: "7" },
          { label: "Returned", value: "8" },
          { label: "Cancelled", value: "9" },
        ],
        value: filterItemStatus,
        onChange: setFilterItemStatus,
      },
    }),
    [filterOrderStatus, filterItemStatus],
  );

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Purchase Product List" />
      {console.log("fetchFullData ::", fetchFullData )}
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
          filterableColumns: ["orderStatus", "itemStatus"],
          onUpdate: handleUpdateClick,
        }}
        export={{
          mapping: exportMapping,
          fileName: "Purchase_Product_List",
          
        }}
      />

      <UpdateOrderItemStatusModal
        show={showUpdateModal}
        onHide={handleModalClose}
        rowData={selectedRow}
        onSave={async (payload) => {
          try {
            const response = await api.put(
              `${API_BASE}/api/orders/updateOrderItemStatus`,
              payload,
            );
            const { normalizeMutationResponse } = await import(
              "../../../utils/apiResponse"
            );
            const result = normalizeMutationResponse(response.data);
            if (!result.ok) {
              throw new Error(result.message || "Failed to update status");
            }

            handleModalClose();
            setRefreshFlag((prev) => prev + 1);
          } catch (error) {
            console.error("Failed to update order item status", error);
            alert(error?.message || "Failed to update order item status");
          }
        }}
      />
    </div>
  );
};

export default PurchaseProductList;
