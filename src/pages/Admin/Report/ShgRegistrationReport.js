import React, { useCallback, useMemo, useEffect, useState, useRef } from "react";
import { useDispatch } from "react-redux";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";

import {
  fetchShgReport,
  fetchBlocksByDistrict,
  fetchFinancialYears,
  shgStatus,
} from "../../../services/shgRegistrationReportService";

import { fetchDistrictDemography } from "../../../features/department/departmentSlice";

/** ---------------- Map Service → Table ---------------- */
const mapApiItemToRow = (item) => ({
  shgId: item.shgId,
  shgName: item.shgName,
  district: item.district,
  block: item.block,
  registrationDate: item.registrationDate,
  contactPerson: item.contactPerson,
  mobileNumber: item.mobileNumber,
  status: item.status,
  warehouse: item.warehouseAssigned || "-",
  onboardingDate:
    item.status === "Approved" ? item.onboardingCompletionDate : "-",
  totalProducts: item.totalProductsPublished,
  totalOrders: item.totalOrdersReceived,
  totalRevenue: item.totalRevenue,
});

const ShgRegistrationReport = () => {
  const dispatch = useDispatch();
  const firstRun = useRef(true);

  /** ---------------- Dropdown data ---------------- */
  const [districtList, setDistrictList] = useState([]);
  const [blockList, setBlockList] = useState([]);
  const [fyList, setFyList] = useState([]);

  /** ---------------- Filters ---------------- */
  const [filterDistrict, setFilterDistrict] = useState("");
  const [filterBlock, setFilterBlock] = useState("");
  const [filterFy, setFilterFy] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  /** ---------------- Load Districts + FY ---------------- */
 useEffect(() => {
  dispatch(fetchDistrictDemography())
    .unwrap()
    .then((res) =>
      setDistrictList(
        (res || []).map((d) => ({
          label: d.demoGraphyNameEnglish,
          value: d.demoGraphyId,
        }))
      )
    );

  // 🔽 Dynamic FY load
  fetchFinancialYears().then(setFyList);
}, [dispatch]);

  /** ---------------- Load Blocks ---------------- */
  useEffect(() => {
    if (!filterDistrict) {
      setBlockList([]);
      setFilterBlock("");
      return;
    }

    fetchBlocksByDistrict(filterDistrict).then(setBlockList);
  }, [filterDistrict]);

  /** ---------------- Paginated API ---------------- */
  const fetchShgReportApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const res = await fetchShgReport({
        fyId: filterFy,
        shgName: search,
        districtId: filterDistrict,
        blockId: filterBlock,
        status: filterStatus,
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
    [filterFy, filterDistrict, filterBlock, filterStatus]
  );

  const fetchFullExportApi = useCallback(async () => {
  const res = await fetchShgReport({
    page: 0,
    size: 100000, // backend max
  });

  return res.list.map(mapApiItemToRow);
}, []);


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
  } = usePaginatedData(fetchShgReportApi, "shgName", fetchFullExportApi);

  /** ---------------- Reset page on filter change (FIXED) ---------------- */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }

    setCurrentPage(1);
  }, [filterFy, filterDistrict, filterBlock, filterStatus, setCurrentPage]);

  /** ---------------- Columns ---------------- */
  const columns = useMemo(
    () => [
      { header: "S.No", render: (_, idx) => (currentPage - 1) * pageSize + idx + 1 },
      { header: "SHG ID", accessor: "shgId" },
      { header: "SHG Name", accessor: "shgName", sortable: true },
      { header: "District", accessor: "district" },
      { header: "Block", accessor: "block" },
      { header: "Registration Date", accessor: "registrationDate" },
      { header: "Contact Person", accessor: "contactPerson" },
      { header: "Mobile Number", accessor: "mobileNumber" },
      { header: "Approval Status", accessor: "status" },
      { header: "Warehouse Assigned", accessor: "warehouse" },
      { header: "Onboarding Completion Date", accessor: "onboardingDate" },
      { header: "Total Products Published", accessor: "totalProducts" },
      { header: "Total Orders Received", accessor: "totalOrders" },
      { header: "Total Revenue", accessor: "totalRevenue" },
    ],
    [currentPage, pageSize]
  );

  /** ---------------- Export Mapping ---------------- */
  const exportMapping = [
    { label: "SHG ID", key: "shgId" },
    { label: "SHG Name", key: "shgName" },
    { label: "District", key: "district" },
    { label: "Block", key: "block" },
    { label: "Registration Date", key: "registrationDate" },
    { label: "Contact Person", key: "contactPerson" },
    { label: "Mobile Number", key: "mobileNumber" },
    { label: "Status", key: "status" },
    { label: "Warehouse Assigned", key: "warehouse" },
    { label: "Onboarding Date", key: "onboardingDate" },
    { label: "Total Products", key: "totalProducts" },
    { label: "Total Orders", key: "totalOrders" },
    { label: "Total Revenue", key: "totalRevenue" },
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
      district: {
        label: "District",
        type: "dropdown",
        options: districtList,
        value: filterDistrict,
        onChange: setFilterDistrict,
      },
      // block: {
      //   label: "Block",
      //   type: "dropdown",
      //   options: blockList,
      //   value: filterBlock,
      //   onChange: setFilterBlock,
      // },
      status: {
        label: "Status",
        type: "dropdown",
        options: shgStatus.map((s) => ({
          label: s.name,
          value: s.id,
        })),
        value: filterStatus,
        onChange: setFilterStatus,
      },
    }),
    [fyList, districtList, blockList, filterFy, filterDistrict, filterBlock, filterStatus]
  );

  /** ---------------- UI ---------------- */
  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="SHG Registration Report" />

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
          filterableColumns: ["fy", "district", "block", "status"],
          onUpdate: null,
        }}
        export={{
          fileName: "SHG_Registration_Report",
          mapping: exportMapping,
          fetchFullData,
        }}
      />
    </div>
  );
};

export default ShgRegistrationReport;
