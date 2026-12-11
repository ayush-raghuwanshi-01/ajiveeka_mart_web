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
  fetchProductPublishedReport,
  fetchFinancialYears,
  productStatus,
  productMemberTypes,
} from "../../../services/productPublishedReportService";


const formatDate = (dateStr) => {
  if (!dateStr) return "-";

  const d = new Date(dateStr);

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = String(d.getFullYear()).slice(-2);

  return `${day}-${month}-${year}`;
};
/** ---------------- Map API → Table ---------------- */
const mapApiItemToRow = (item) => ({
  productId: item.productId ?? "-",
  productName: item.productName ?? "-",
  shgName: item.shgName ?? "-",
  district: item.district ?? "-",
  block: item.block ?? "-",
  category: item.category ?? "-",
  mrp: item.mrp ?? "-",
  sellingPrice: item.sellingPrice ?? "-",
 listingDate: formatDate(item.listingDate),
  status: item.statusText ?? "-",
  memberType: item.memberType ?? "-",
  rejectionReason:
    item.statusText === "Reject" ? item.rejectionReason || "-" : "-",
});

const ProductPublishedReport = () => {
  const firstRun = useRef(true);

  /** ---------------- Dropdown Data ---------------- */
  const [fyList, setFyList] = useState([]);
  const [statusList, setStatusList] = useState([]);
  const [memberTypeList, setMemberTypeList] = useState([]);

  /** ---------------- Filters ---------------- */
  const [filterFy, setFilterFy] = useState(null);
  const [filterStatus, setFilterStatus] = useState(null);
  const [filterMemberType, setFilterMemberType] = useState(null);

  /** ---------------- Load Static Dropdowns ---------------- */
 useEffect(() => {
  const loadDropdowns = async () => {
    const fyData = await fetchFinancialYears();

    setFyList(
      fyData.map((fy) => ({
        label: fy.year,
        value: fy.id,
      }))
    );

    setStatusList(productStatus.map((s) => ({
      label: s.name,
      value: s.id,
    })));

    setMemberTypeList(productMemberTypes.map((m) => ({
      label: m.name,
      value: m.id,
    })));
  };

  loadDropdowns();
}, []);

  /** ---------------- Paginated API ---------------- */
  const fetchProductReportApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const res = await fetchProductPublishedReport({
        fyId: filterFy ?? null, // ✅ ALWAYS send fyId
        shgName: search || null,
        status: filterStatus ?? null,
        memberType: filterMemberType ?? null,
        page: page - 1, // backend is 0-based
        size: pageSize,
        sortField,
        sortOrder,
      });

      return {
        data: res.list.map(mapApiItemToRow),
        totalRecords: res.totalRecords,
      };
    },
    [filterFy, filterStatus, filterMemberType]
  );

  /** ---------------- Export API ---------------- */
  const fetchFullExportApi = useCallback(async () => {
    const res = await fetchProductPublishedReport({
      fyId: filterFy ?? null,
      status: filterStatus ?? null,
      memberType: filterMemberType ?? null,
      page: 0,
      size: 100000,
    });

    return res.list.map(mapApiItemToRow);
  }, [filterFy, filterStatus, filterMemberType]);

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
    fetchProductReportApi,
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
  }, [filterFy, filterStatus, filterMemberType, setCurrentPage]);

  /** ---------------- Columns ---------------- */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        render: (_, idx) =>
          (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "Product ID", accessor: "productId" },
      { header: "Product Name", accessor: "productName", sortable: true },
      { header: "SHG Name", accessor: "shgName", sortable: true },
      { header: "District", accessor: "district" },
      { header: "Block", accessor: "block" },
      { header: "Category", accessor: "category" },
      { header: "Actual Price", accessor: "mrp" },
      { header: "Selling Price", accessor: "sellingPrice" },
      { header: "Listing Date", accessor: "listingDate" },
      { header: "Status", accessor: "status" },
      { header: "Member Type", accessor: "memberType" },
      //{ header: "Rejection Reason", accessor: "rejectionReason" },
    ],
    [currentPage, pageSize]
  );

  /** ---------------- Export Mapping ---------------- */
  const exportMapping = [
    { label: "Product ID", key: "productId" },
    { label: "Product Name", key: "productName" },
    { label: "SHG Name", key: "shgName" },
    { label: "District", key: "district" },
    { label: "Block", key: "block" },
    { label: "Category", key: "category" },
    { label: "MRP", key: "mrp" },
    { label: "Selling Price", key: "sellingPrice" },
    { label: "Listing Date", key: "listingDate" },
    { label: "Status", key: "status" },
    { label: "Member Type", key: "memberType" },
   // { label: "Rejection Reason", key: "rejectionReason" },
  ];

  /** ---------------- Filter Config ---------------- */
  const filterConfig = useMemo(
    () => ({
      fy: {
        label: "Financial Year",
        type: "dropdown",
        options: fyList,
        value: filterFy,
        onChange: setFilterFy,
      },
      status: {
        label: "Status",
        type: "dropdown",
        options: statusList,
        value: filterStatus,
        onChange: setFilterStatus,
      },
      memberType: {
        label: "Member Type",
        type: "dropdown",
        options: memberTypeList,
        value: filterMemberType,
        onChange: setFilterMemberType,
      },
    }),
    [fyList, statusList, memberTypeList, filterFy, filterStatus, filterMemberType]
  );

  /** ---------------- UI ---------------- */
  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Product Published Report" />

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
          filterableColumns: ["fy", "status", "memberType"], // SHG Name via search
          onUpdate: null,
        }}
        export={{
          fileName: "Product_Published_Report",
          mapping: exportMapping,
          fetchFullData,
        }}
      />
    </div>
  );
};

export default ProductPublishedReport;
