import React, {
  useCallback,
  useMemo,
  useEffect,
  useState,
  useRef,
} from "react";

import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";

import { usePaginatedData } from "../../../hooks/usePaginatedData";

import { fetchFinancialYears } from "../../../services/shgRegistrationReportService";

import {
  fetchCollectionReport,
  fetchAllCollectionForExport,
} from "../../../services/collectionReportService";

/** ---------------- Map API → Table Row ---------------- */
const mapApiItemToRow = (item) => ({
  orderId: item.orderId,
  orderNumber: item.orderNumber,
  orderDate: item.orderDate,

  customerName: item.customerName,
  customerMobile: item.customerMobile,
  customerEmail: item.customerEmail,

  orderAmount: item.orderAmount,

  paymentStatus: item.paymentStatus,
  paymentMode: item.paymentMode,
  paymentTransactionId: item.paymentTransactionId,

  shgCode: item.shgCode,
  shgName: item.shgName,

  productName: item.productName,
  productQuantity: item.productQuantity,

  warehouseId: item.warehouseId,
  warehouseName: item.warehouseName,

  financialYear: item.financialYear,
});

/** ==================================================== */

const CollectionReport = () => {
  const firstRun = useRef(true);

  /** ---------------- Financial Years ---------------- */
  const [financialYears, setFinancialYears] = useState([]);

  /** ---------------- Filters ---------------- */
  // Collection API expects year label (e.g. "2025-26"), not numeric id
  const [filterFy, setFilterFy] = useState("");

  useEffect(() => {
    const loadFy = async () => {
      const fyList = await fetchFinancialYears();
      setFinancialYears(
        (fyList || []).map((fy) => ({
          label: fy.label || fy.year,
          value: fy.year || fy.label,
        })),
      );
    };
    loadFy();
  }, []);

  /** ---------------- Paginated API ---------------- */
  const fetchCollectionApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const res = await fetchCollectionReport({
        page: page - 1,
        size: pageSize,
        sortField,
        sortOrder,
        search,
        financialYear: filterFy,
      });

      return {
        data: res.list.map(mapApiItemToRow),
        totalRecords: res.totalRecords,
      };
    },
    [filterFy],
  );

  /** ---------------- Export API ---------------- */
  const fetchFullExportApi = useCallback(async () => {
    const res = await fetchAllCollectionForExport({
      search: "",
      financialYear: filterFy,
    });

    return res.map(mapApiItemToRow);
  }, [filterFy]);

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
    // fetchFullData,
  } = usePaginatedData(fetchCollectionApi, "orderNumber", fetchFullExportApi);

  /** ---------------- Reset page on filter change ---------------- */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }

    setCurrentPage(1);
  }, [filterFy, setCurrentPage]);

  /** ---------------- Columns ---------------- */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },

      {
        header: "Order ID",
        accessor: "orderId",
        sortable: true,
      },

      {
        header: "Order No.",
        accessor: "orderNumber",
        sortable: true,
      },

      {
        header: "Order Date",
        accessor: "orderDate",
      },

      {
        header: "Customer Name",
        accessor: "customerName",
        sortable: true,
      },

      {
        header: "Customer Mobile",
        accessor: "customerMobile",
      },

      {
        header: "Customer Email",
        accessor: "customerEmail",
      },

      {
        header: "Order Amount",
        accessor: "orderAmount",
      },

      {
        header: "Payment Status",
        accessor: "paymentStatus",
      },

      {
        header: "Payment Mode",
        accessor: "paymentMode",
      },

      // {
      //   header: "Payment Transaction ID",
      //   accessor: "paymentTransactionId",
      // },

      {
        header: "SHG Code",
        accessor: "shgCode",
      },

      {
        header: "SHG Name",
        accessor: "shgName",
      },

      {
        header: "Product Name",
        accessor: "productName",
      },

      {
        header: "Product Quantity",
        accessor: "productQuantity",
      },

      // {
      //   header: "Warehouse ID",
      //   accessor: "warehouseId",
      // },

      {
        header: "Warehouse Name",
        accessor: "warehouseName",
      },

      {
        header: "Financial Year",
        accessor: "financialYear",
      },

      {
        header: "Created  Date", // order date and crated date both are same
        accessor: "orderDate",
      },
    ],
    [currentPage, pageSize],
  );

  /** ---------------- Export Mapping ---------------- */
  const exportMapping = [
    {
      label: "Order ID",
      key: "orderId",
    },

    {
      label: "Order No.",
      key: "orderNumber",
    },

    {
      label: "Order Date",
      key: "orderDate",
    },

    {
      label: "Customer Name",
      key: "customerName",
    },

    {
      label: "Customer Mobile",
      key: "customerMobile",
    },

    {
      label: "Customer Email",
      key: "customerEmail",
    },

    {
      label: "Order Amount",
      key: "orderAmount",
    },

    {
      label: "Payment Status",
      key: "paymentStatus",
    },

    {
      label: "Payment Mode",
      key: "paymentMode",
    },

    {
      label: "Payment Transaction ID",
      key: "paymentTransactionId",
    },

    {
      label: "SHG Code",
      key: "shgCode",
    },

    {
      label: "SHG Name",
      key: "shgName",
    },

    {
      label: "Product Name",
      key: "productName",
    },

    {
      label: "Product Quantity",
      key: "productQuantity",
    },

    {
      label: "Warehouse ID",
      key: "warehouseId",
    },

    {
      label: "Warehouse Name",
      key: "warehouseName",
    },

    {
      label: "Financial Year",
      key: "financialYear",
    },
    {
      label: "Created Date",
      key: "orderDate",
    },
  ];

  /** ---------------- Filters Config ---------------- */
  const filterConfig = useMemo(
    () => ({
      fy: {
        label: "Financial Year",
        type: "dropdown",
        options: financialYears,
        value: filterFy,
        onChange: setFilterFy,
      },
    }),
    [financialYears, filterFy],
  );

  /** ---------------- UI ---------------- */
  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Payment Collection Report" />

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

          // fetchFullData,
          fetchFullData: fetchFullExportApi,

          filters: filterConfig,

          filterableColumns: ["fy"],

          onUpdate: null,
        }}
        export={{
          fileName: "Collection_Report",
          mapping: exportMapping,
          // fetchFullData,
          fetchFullData: fetchFullExportApi,
        }}
      />
    </div>
  );
};

export default CollectionReport;
