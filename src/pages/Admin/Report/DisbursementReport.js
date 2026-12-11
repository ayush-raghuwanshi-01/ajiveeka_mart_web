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
  fetchFinancialYears,
  fetchBlocksByDistrict,
} from "../../../services/shgRegistrationReportService";

import {
  fetchDisbursementReport,
  fetchAllDisbursementForExport,
} from "../../../services/disbursementReportService";

import { fetchDistrictDemography } from "../../../services/departmentService";

/** ---------------- Map API → Table Row ---------------- */
const mapApiItemToRow = (item) => ({
  beneficiaryId: item.beneficiaryId,
  beneficiaryName: item.beneficiaryName,

  shgMemberId: item.shgMemberId,
  shgCode: item.shgCode,
  shgName: item.shgName,

  districtName: item.districtName,
  blockName: item.blockName,

  accountNumber: item.accountNumber,
  bankName: item.bankName,
  branchName: item.branchName,
  ifscCode: item.ifscCode,

  individualAmount: item.individualAmount,

  orderNumber: item.orderNumber,

  // paymentStatusId: item.paymentStatusId,

  paymentStatusId: item?.paymentStatusId ?? null,

  paymentStatus:
    String(item?.paymentStatusId) === "110"
      ? "Failed"
      : String(item?.paymentStatusId) === "120"
        ? "Success"
        : "-",

  paymentYear: item.paymentYear,

  productName: item.productName,

  warehouseId: item.warehouseId,
  warehouseName: item.warehouseName,
  warehouseAddress: item.warehouseAddress,

  createdBy: item.createdBy,
  createdDate: item.createdDate,
});

/** ==================================================== */

const DisbursementReport = () => {
  const firstRun = useRef(true);

  /** ---------------- Financial Years ---------------- */
  const [financialYears, setFinancialYears] = useState([]);

  /** ---------------- Districts ---------------- */
  const [districts, setDistricts] = useState([]);

  /** ---------------- Blocks ---------------- */
  const [blocks, setBlocks] = useState([]);

  /** ---------------- Filters ---------------- */
  const [filterFy, setFilterFy] = useState("");
  const [filterDistrict, setFilterDistrict] = useState("");
  const [filterBlock, setFilterBlock] = useState("");

  // helper method
  const getDisbursementFinancialYear = (financialYear) => {
    if (!financialYear) return "";

    const parts = financialYear.split("-");

    if (parts.length === 2) {
      const endYear = parts[1];

      // 26 → 2026
      if (endYear.length === 2) {
        return `20${endYear}`;
      }

      return endYear;
    }

    return financialYear;
  };

  const exportFiltersRef = useRef({
    financialYear: "",
    districtId: "",
    blockId: "",
    search: "",//
  });

  // exportFiltersRef.current = {
  //   financialYear: getDisbursementFinancialYear(filterFy),
  //   districtId: filterDistrict,
  //   blockId: filterBlock,
  // };

  useEffect(() => {    //
  exportFiltersRef.current = {
    ...exportFiltersRef.current,
    financialYear: getDisbursementFinancialYear(filterFy),
    districtId: filterDistrict,
    blockId: filterBlock,
  };
}, [filterFy, filterDistrict, filterBlock]);

  /** ---------------- Load Financial Years ---------------- */
  // useEffect(() => {
  //   const loadFy = async () => {
  //     const fyList = await fetchFinancialYears();

  //     setFinancialYears(fyList);

  //     // Default select first FY
  //     if (fyList.length > 0) {
  //       setFilterFy(fyList[0].value);
  //     }
  //   };

  //   loadFy();
  // }, []);

  useEffect(() => {
    const loadFy = async () => {
      const fyList = await fetchFinancialYears();

      const disbursementFyList = (fyList || []).map((fy) => {
        const year = getDisbursementFinancialYear(fy.value);

        return {
          label: year,
          value: year,
        };
      });

      setFinancialYears(disbursementFyList);

      // Default select first FY
      if (disbursementFyList.length > 0) {
        setFilterFy(disbursementFyList[0].value);
      }
    };

    loadFy();
  }, []);

  /** ---------------- Load Districts ---------------- */

  useEffect(() => {
    const loadDistricts = async () => {
      const districtList = await fetchDistrictDemography();

      setDistricts(
        (districtList || []).map((district) => ({
          label:
            district.demoGraphyNameEnglish ||
            district.name ||
            district.districtName ||
            "-",

          value: district.demoGraphyId || district.id || district.districtId,
        })),
      );
    };

    loadDistricts();
  }, []);

  /** ---------------- Load Blocks By District ---------------- */
  useEffect(() => {
    const loadBlocks = async () => {
      if (!filterDistrict) {
        setBlocks([]);
        setFilterBlock("");
        return;
      }

      const blockList = await fetchBlocksByDistrict(filterDistrict);

      setBlocks(blockList || []);

      // Reset selected block when district changes
      setFilterBlock("");
    };

    loadBlocks();
  }, [filterDistrict]);

  /** ---------------- Paginated API ---------------- */
  const fetchDisbursementApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const res = await fetchDisbursementReport({
        page: page - 1,
        size: pageSize,
        sortField,
        sortOrder,
        search,

        // financialYear: filterFy,
        financialYear: getDisbursementFinancialYear(filterFy),
        districtId: filterDistrict,
        blockId: filterBlock,
      });

      return {
        data: res.list.map(mapApiItemToRow),
        totalRecords: res.totalRecords,
      };
    },
    [filterFy, filterDistrict, filterBlock],
  );

  /** ---------------- Export API ---------------- */

  // const fetchFullExportApi = useCallback(async () => {
  //   const { financialYear, districtId, blockId } = exportFiltersRef.current;

  //   const res = await fetchAllDisbursementForExport({
  //     search: "",
  //     financialYear,
  //     districtId,
  //     blockId,
  //   });

  //   return res.map(mapApiItemToRow);
  // }, []);

  const fetchFullExportApi = useCallback(async () => {   ///
  const {
    financialYear,
    districtId,
    blockId,
    search,
  } = exportFiltersRef.current;

  const res = await fetchAllDisbursementForExport({
    search,
    financialYear,
    districtId,
    blockId,
  });

  return res.map(mapApiItemToRow);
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

    // fetchFullData,
  } = usePaginatedData(
    fetchDisbursementApi,
    "beneficiaryName",
    fetchFullExportApi,
  );

  const handleSearchChange = useCallback(   // 
  (value) => {
    exportFiltersRef.current.search = value;
    setSearch(value);
  },
  [setSearch]
);

  /** ---------------- Reset page on filter change ---------------- */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }

    setCurrentPage(1);
  }, [filterFy, filterDistrict, filterBlock, setCurrentPage]);

  /** ---------------- Columns ---------------- */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },

      {
        header: "Beneficiary ID",
        accessor: "beneficiaryId",
        sortable: true,
      },

      {
        header: "Beneficiary Name",
        accessor: "beneficiaryName",
        sortable: true,
      },

      // {
      //   header: "SHG Member ID",
      //   accessor: "shgMemberId",
      // },

      {
        header: "SHG Code",
        accessor: "shgCode",
        sortable: true,
      },

      {
        header: "SHG Name",
        accessor: "shgName",
        sortable: true,
      },

      {
        header: "District",
        accessor: "districtName",
        sortable: true,
      },

      {
        header: "Block",
        accessor: "blockName",
        sortable: true,
      },

      {
        header: "Account Number",
        accessor: "accountNumber",
      },

      {
        header: "Bank Name",
        accessor: "bankName",
        sortable: true,
      },

      {
        header: "Branch Name",
        accessor: "branchName",
      },

      {
        header: "IFSC Code",
        accessor: "ifscCode",
      },

      {
        header: "Individual Amount",
        accessor: "individualAmount",
      },

      {
        header: "Order Number",
        accessor: "orderNumber",
        sortable: true,
      },

      {
        // header: "Payment Status ID",
        // accessor: "paymentStatusId",
        header: "Payment Status",
        accessor: "paymentStatus",
      },

      {
        header: "Payment Year",
        accessor: "paymentYear",
      },

      {
        header: "Product Name",
        accessor: "productName",
        sortable: true,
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
        header: "Warehouse Address",
        accessor: "warehouseAddress",
      },

      {
        header: "Created By",
        accessor: "createdBy",
      },

      {
        header: "Created Date",
        accessor: "createdDate",
      },
    ],
    [currentPage, pageSize],
  );

  /** ---------------- Export Mapping ---------------- */
  const exportMapping = [
    {
      label: "Beneficiary ID",
      key: "beneficiaryId",
    },

    {
      label: "Beneficiary Name",
      key: "beneficiaryName",
    },

    {
      label: "SHG Member ID",
      key: "shgMemberId",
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
      label: "District",
      key: "districtName",
    },

    {
      label: "Block",
      key: "blockName",
    },

    {
      label: "Account Number",
      key: "accountNumber",
    },

    {
      label: "Bank Name",
      key: "bankName",
    },

    {
      label: "Branch Name",
      key: "branchName",
    },

    {
      label: "IFSC Code",
      key: "ifscCode",
    },

    {
      label: "Individual Amount",
      key: "individualAmount",
    },

    {
      label: "Order Number",
      key: "orderNumber",
    },

    {
      // label: "Payment Status ID",
      // key: "paymentStatusId",
      label: "Payment Status",
      key: "paymentStatus",
    },

    {
      label: "Payment Year",
      key: "paymentYear",
    },

    {
      label: "Product Name",
      key: "productName",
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
      label: "Warehouse Address",
      key: "warehouseAddress",
    },

    {
      label: "Created By",
      key: "createdBy",
    },

    {
      label: "Created Date",
      key: "createdDate",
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

      district: {
        label: "District",
        type: "dropdown",
        options: districts,
        value: filterDistrict,
        onChange: setFilterDistrict,
      },

      block: {
        label: "Block",
        type: "dropdown",
        options: blocks,
        value: filterBlock,
        onChange: setFilterBlock,
      },
    }),
    [financialYears, filterFy, districts, filterDistrict, blocks, filterBlock],
  );

  /** ---------------- UI ---------------- */
  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Payment Disbursement Report" />

      <DataTable
        config={{
          columns,
          data: data || [],

          search,
          // setSearch,
          setSearch: handleSearchChange,  //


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

          filterableColumns: ["fy", "district", "block"],

          onUpdate: null,
        }}
        export={{
          fileName: "Disbursement_Report",
          mapping: exportMapping,
          // fetchDistrictDemography
          // fetchFullData,
          fetchFullData: fetchFullExportApi,
        }}
      />
    </div>
  );
};

export default DisbursementReport;
