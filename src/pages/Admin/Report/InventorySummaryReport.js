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

import {
  fetchInventorySummaryReport,
   
} from "../../../services/inventorySummaryReportService";
import { fetchFinancialYears } from "../../../services/shgRegistrationReportService";
/** ---------------- Static Financial Years ---------------- */

/** ---------------- Map API → Table ---------------- */
const mapApiItemToRow = (item) => ({
  warehouseName: item.warehouseName ?? "-",
  productId: item.productId ?? "-",
  productName: item.productName ?? "-",
  shgName: item.shgName ?? "-",
  stockIn: item.stockIn ?? 0,
  stockOut: item.stockOut ?? 0,
});

/** ======================================================== */
const InventorySummaryReport = () => {
  const firstRun = useRef(true);
const [financialYears, setFinancialYears] = useState([]);
  /** ---------------- Filters ---------------- */
  const [filterFy, setFilterFy] = useState(null);
  const [filterWarehouse, setFilterWarehouse] = useState("");
  const [debouncedWarehouse, setDebouncedWarehouse] = useState("");

  useEffect(() => {
  const loadFy = async () => {
    const fyList = await fetchFinancialYears();
    setFinancialYears(fyList);
  };

  loadFy();
}, []);
  /** ---------------- Debounce Warehouse Input ---------------- */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedWarehouse(filterWarehouse);
    }, 500); // ⏳ debounce delay

    return () => clearTimeout(timer);
  }, [filterWarehouse]);

  /** ---------------- Paginated API ---------------- */
  const fetchInventoryApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const res = await fetchInventorySummaryReport({
        fyId: filterFy ?? null,
        shgName: search || null,                  // SHG Name via search
        warehouseFilter: debouncedWarehouse || null, // ✅ DEBOUNCED VALUE
        page: page - 1,
        size: pageSize,
        sortField,
        sortOrder,
      });

      return {
        data: res.list.map(mapApiItemToRow),
        totalRecords: res.totalRecords,
      };
    },
    [filterFy, debouncedWarehouse]
  );

  /** ---------------- Export API ---------------- */
  const fetchFullExportApi = useCallback(async () => {
    const res = await fetchInventorySummaryReport({
      fyId: filterFy ?? null,
      warehouseFilter: debouncedWarehouse || null, // ✅ DEBOUNCED VALUE
      page: 0,
      size: 100000,
    });

    return res.list.map(mapApiItemToRow);
  }, [filterFy, debouncedWarehouse]);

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
  } = usePaginatedData(
    fetchInventoryApi,
    "productName",
    fetchFullExportApi
  );

  /** ---------------- Reset Page on Filter Change ---------------- */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setCurrentPage(1);
  }, [filterFy, debouncedWarehouse, setCurrentPage]);

  /** ---------------- Columns ---------------- */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        render: (_, idx) =>
          (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "Warehouse Name", accessor: "warehouseName", sortable: true },
      { header: "Product ID", accessor: "productId" },
      { header: "Product Name", accessor: "productName", sortable: true },
      { header: "SHG Name", accessor: "shgName", sortable: true },
      { header: "Stock In", accessor: "stockIn" },
      { header: "Stock Out", accessor: "stockOut" },
    ],
    [currentPage, pageSize]
  );

  /** ---------------- Export Mapping ---------------- */
  const exportMapping = [
    { label: "Warehouse Name", key: "warehouseName" },
    { label: "Product ID", key: "productId" },
    { label: "Product Name", key: "productName" },
    { label: "SHG Name", key: "shgName" },
    { label: "Stock In", key: "stockIn" },
    { label: "Stock Out", key: "stockOut" },
  ];

  /** ---------------- Filter Config ---------------- */
  const filterConfig = useMemo(
  () => ({
    fy: {
      label: "Financial Year",
      type: "dropdown",
      options: financialYears,
      value: filterFy,
      onChange: setFilterFy,
    },
    warehouse: {
      label: "Warehouse Name",
      type: "text",
      value: filterWarehouse,
      onChange: setFilterWarehouse,
     
    },
  }),
  [financialYears, filterFy, filterWarehouse]   // 👈 add this
);

  /** ---------------- UI ---------------- */
  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Inventory Summary Report" />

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
          filterableColumns: ["fy", "warehouse"],
          onUpdate: null,
        }}
        export={{
          fileName: "Inventory_Summary_Report",
          mapping: exportMapping,
          fetchFullData,
        }}
      />
    </div>
  );
};

export default InventorySummaryReport;
