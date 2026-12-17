import React, { useEffect, useState, useContext } from "react";
import { FaEye } from "react-icons/fa";
import api from "../../../services/api";
import { exportToExcel, exportToPDF } from "../../../utils/exportUtils";

import {
  Table,
  Button,
  Modal,
  Form,
  Spinner,
  Container,
  Row,
  Col,
  InputGroup,
  Pagination,
} from "react-bootstrap";

import "bootstrap/dist/css/bootstrap.min.css";
import { AuthContext } from "../../../context/AuthContext";
import Swal from "sweetalert2";

//===================For Satic Approval Visulisation===============

const formatDateOnly = (value) => {
  if (!value) return "—";

  const raw = String(value).trim();

  // Preserve the date from ISO or MySQL date/time values
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }

  // Handle other valid date formats
  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
};

const ApprovalCell = ({ details }) => {
  if (!details || !details.approved) {
    return (
      <div className="shg-approval-cell">
        <span
          className="badge bg-warning text-dark"
          style={{
            padding: "7px 9px",
            whiteSpace: "normal",
            width: "fit-content",
          }}
        >
          Pending Approval
        </span>

        <div className="shg-approval-empty">
          Approval details are not available yet.
        </div>
      </div>
    );
  }

  return (
    <div className="shg-approval-cell">
      <div className="shg-approval-field">
        <span className="shg-field-label">Approved By</span>
        <span className="shg-field-value">{details.officerName || "—"}</span>
      </div>

      <div className="shg-approval-field">
        <span className="shg-field-label">Contact Number</span>
        <span className="shg-field-value">
          {details.officerContactNumber || "—"}
        </span>
      </div>

      <div className="shg-approval-field">
        <span className="shg-field-label">Designation</span>
        <span className="shg-field-value">
          {details.officerDesignation || "—"}
        </span>
      </div>

      <div className="shg-approval-field">
        <span className="shg-field-label">Approved Date</span>
        <span className="shg-field-value">
          {formatDate(details.approvedDate)}
        </span>
      </div>
    </div>
  );
};
// =======================================================================

const pinkTheme = {
  backgroundColor: "#ffe6f0",
  color: "#d63384",
  borderColor: "#f8c1d9",
};

const Shginformation = () => {
  // to show block level and district level deatils of SHG
  //============================================================
  const [showSHGModal, setShowSHGModal] = useState(false);

  const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "";

  const [exportLoading, setExportLoading] = useState("");

  // ============================================================
  // DATA STATES
  // ============================================================

  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);

  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [selectedAction, setSelectedAction] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);

  const [remark, setRemark] = useState("");
  const [searchCode, setSearchCode] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");

  const [userLevel, setUserLevel] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showMemberModal, setShowMemberModal] = useState(false);

  const [selectedShgData, setSelectedShgData] = useState([]);
  // Selected SHG for Approval Officer Details Modal
const [selectedSHGRow, setSelectedSHGRow] = useState(null);

  const { demography } = useContext(AuthContext);

  // ============================================================
  // SERVER SIDE PAGINATION
  // ============================================================

  const [currentPage, setCurrentPage] = useState(1);

  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [totalRecords, setTotalRecords] = useState(0);

  // ============================================================
  // DISTRICT / BLOCK
  // ============================================================

  const [districtList, setDistrictList] = useState([]);

  const [blockList, setBlockList] = useState([]);

  const [filterDistrict, setFilterDistrict] = useState("");

  const [filterBlock, setFilterBlock] = useState("");

  // ============================================================
  // GET USER LEVEL
  // ============================================================

  useEffect(() => {
    if (demography?.demographyTypeName) {
      const level = demography.demographyTypeName.toUpperCase();

      if (["BLOCK", "DISTRICT", "STATE"].includes(level)) {
        setUserLevel(level);
      } else {
        setUserLevel("BLOCK");
      }
    }
  }, [demography]);

  // ============================================================
  // FETCH DISTRICTS FOR STATE USER
  // ============================================================

  useEffect(() => {
    if (userLevel === "STATE") {
      api
        .get("/department/fetchDistrictDemography", {
          withCredentials: true,
        })
        .then(async (res) => {
          const { unwrapDataTable } = await import("../../../utils/apiResponse");
          const districts = unwrapDataTable(res.data).aaData;

          setDistrictList(
            districts.map((d) => ({
              label: d.demoGraphyNameEnglish,
              value: d.demoGraphyId,
            })),
          );
        })
        .catch(() => setDistrictList([]));
    }

    // ========================================================
    // DISTRICT USER → FETCH BLOCKS
    // ========================================================

    if (userLevel === "DISTRICT") {
      const districtId = demography?.demographyId;

      if (!districtId) return;

      api
        .get(`/department/fetchBlockByDistrictSRLM/${districtId}`, {
          withCredentials: true,
        })
        .then(async (res) => {
          const { unwrapDataTable } = await import("../../../utils/apiResponse");
          const blocks = unwrapDataTable(res.data).aaData;

          setBlockList(
            blocks.map((b) => ({
              label: b.demoGraphyNameEnglish,
              value: b.demoGraphyId,
            })),
          );
        })
        .catch(() => setBlockList([]));
    }
  }, [userLevel, demography]);

  // ============================================================
  // STATE USER → FETCH BLOCKS WHEN DISTRICT CHANGES
  // ============================================================
  // comment for bloock filter
  // useEffect(() => {
  //   if (
  //     userLevel !== "STATE" ||
  //     !filterDistrict
  //   ) {
  //     return;
  //   }

  //   api
  //     .get(
  //       `/department/fetchBlockByDistrictSRLM/${filterDistrict}`,
  //       {
  //         withCredentials: true,
  //       }
  //     )
  //     .then((res) => {
  //       const blocks =
  //         res.data?.aaData || [];

  //       setBlockList(
  //         blocks.map((b) => ({
  //           label:
  //             b.demoGraphyNameEnglish,
  //           value:
  //             b.demoGraphyId,
  //         }))
  //       );

  //       setFilterBlock("");
  //     })
  //     .catch(() =>
  //       setBlockList([])
  //     );
  // }, [
  //   filterDistrict,
  //   userLevel,
  // ]);

  useEffect(() => {
    if (userLevel !== "STATE") return;

    if (!filterDistrict) {
      setBlockList([]);
      setFilterBlock("");
      return;
    }

    api
      .get(`/department/fetchBlockByDistrictSRLM/${filterDistrict}`, {
        withCredentials: true,
      })
      .then(async (res) => {
        const { unwrapDataTable } = await import("../../../utils/apiResponse");
        const blocks = unwrapDataTable(res.data).aaData;

        setBlockList(
          blocks.map((b) => ({
            label: b.demoGraphyNameEnglish,
            value: b.demoGraphyId,
          })),
        );
      })
      .catch(() => {
        setBlockList([]);
      });
  }, [filterDistrict, userLevel]);

  // ============================================================
  // RENDER ACTION BUTTONS
  // ============================================================

  const renderActionButtons = (row, level) => {
    if (level === "BLOCK") {
      if (row.isApprovedByBlock === 0) {
        return (
          <>
            <Button
              size="sm"
              style={{
                backgroundColor: "#ff66a3",
                border: "none",
                marginRight: "8px",
              }}
              onClick={() => handleActionClick(row, "approve")}
            >
              Approve
            </Button>

            <Button
              size="sm"
              style={{
                backgroundColor: "#ff66a3",
                border: "none",
              }}
              onClick={() => handleActionClick(row, "reject")}
            >
              Reject
            </Button>
          </>
        );
      }

      return <span style={{ color: "green" }}>Completed</span>;
    }

    if (level === "DISTRICT") {
      if (row.isApprovedByBlock === 1 && row.isApprovedByDistrict === 0) {
        return (
          <>
            <Button
              size="sm"
              style={{
                backgroundColor: "#ff66a3",
                border: "none",
                marginRight: "8px",
              }}
              onClick={() => handleActionClick(row, "approve")}
            >
              Approve
            </Button>

            <Button
              size="sm"
              style={{
                backgroundColor: "#ff66a3",
                border: "none",
              }}
              onClick={() => handleActionClick(row, "reject")}
            >
              Reject
            </Button>
          </>
        );
      }

      if (row.isApprovedByDistrict === 1 || row.isApprovedByDistrict === 2) {
        return <span style={{ color: "green" }}>Completed</span>;
      }

      return <span>NA</span>;
    }

    if (level === "STATE") {
      if (
        row.isApprovedByBlock === 1 &&
        row.isApprovedByDistrict === 1 &&
        row.isApprovedByState === 0
      ) {
        return (
          <>
            <Button
              size="sm"
              style={{
                backgroundColor: "#ff66a3",
                border: "none",
                marginRight: "8px",
              }}
              onClick={() => handleActionClick(row, "approve")}
            >
              Approve
            </Button>

            <Button
              size="sm"
              style={{
                backgroundColor: "#ff66a3",
                border: "none",
              }}
              onClick={() => handleActionClick(row, "reject")}
            >
              Reject
            </Button>
          </>
        );
      }

      if (row.isApprovedByState === 1 || row.isApprovedByState === 2) {
        return <span style={{ color: "green" }}>Completed</span>;
      }

      return <span>NA</span>;
    }

    return <span>—</span>;
  };

  // ============================================================
  // GET LATEST REMARK
  // ============================================================

  const getLatestRemark = (item) => {
    if ([1, 2].includes(item.isApprovedByState)) {
      return item.remarkByState || "-";
    }

    if ([1, 2].includes(item.isApprovedByDistrict)) {
      return item.remarkByDistrict || "-";
    }

    if ([1, 2].includes(item.isApprovedByBlock)) {
      return item.remarkByBlock || "-";
    }

    return "-";
  };

  // ============================================================
  // OLD FETCH CODE
  // COMMENTED OUT - NOT DELETED
  // ============================================================

  /*
  useEffect(() => {
    let isMounted = true;

    setLoading(true);

    api
      .get("/department/viewSHGData", {
        withCredentials: true
      })
      .then((res) => {
        if (!isMounted) return;

        const list = Array.isArray(
          res.data?.shgList
        )
          ? res.data.shgList
          : [];

        setData(list);
        setFilteredData(list);

        if (
          userLevel === "DISTRICT" &&
          list.length > 0
        ) {
          const districtIdFromSHG =
            list[0]
              .districtDemographyId;

          api
            .get(
              `/department/fetchBlockByDistrictSRLM/${districtIdFromSHG}`,
              {
                withCredentials: true
              }
            )
            .then(async (res) => {
              const { unwrapDataTable } = await import(
                "../../../utils/apiResponse"
              );
              const blocks = unwrapDataTable(res.data).aaData;

              setBlockList(
                blocks.map((b) => ({
                  label:
                    b.demoGraphyNameEnglish,
                  value:
                    b.demoGraphyId
                }))
              );
            })
            .catch(() =>
              setBlockList([])
            );
        }
      })
      .catch((err) =>
        console.error(
          "Error fetching SHG data:",
          err
        )
      )
      .finally(() => {
        if (isMounted)
          setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [userLevel]);
  */

  const isApprovalDone = (value) => {
    return (
      value === 1 ||
      value === "1" ||
      value === true ||
      value === "Y" ||
      value === "y"
    );
  };

  // ============================================================
  // NEW SERVER SIDE PAGINATION FETCH
  // ============================================================

  const fetchPaginatedSHGData = async (
    page = currentPage,
    size = itemsPerPage,
  ) => {
    setLoading(true);

    try {
      const start = (page - 1) * size;

      // ========================================================
      // BACKEND PARAMETERS
      // ========================================================

      const params = {
        iDisplayStart: start,
        iDisplayLength: size,

        searchBoxVal: searchCode?.trim() || "",

        district: filterDistrict || "",

        block: filterBlock || "",

        localbody: "",

        /*
         * Backend currently accepts isApproved.
         *
         * "Approved" is sent as Y.
         * Other detailed statuses require corresponding
         * backend DAO mapping.
         */
        // isApproved:
        //   statusFilter === "Approved"
        //     ? "Y"
        //     : "",
        status: statusFilter || "All",

        isApproved: "",
        isBlock: "Y",
      };

      const res = await api.get("/department/viewSHGData", {
        params,
        withCredentials: true,
      });

      const { unwrapApiResponse, unwrapDataTable } = await import(
        "../../../utils/apiResponse"
      );
      const response =
        res.data?.status === true
          ? unwrapApiResponse(res.data) || {}
          : res.data || {};

      // ========================================================
      // SERVER DATA (content / aaData / shgList dual-read)
      // ========================================================

      const table = unwrapDataTable(
        res.data?.status === true ? res.data : { status: true, data: response },
      );
      const list = Array.isArray(table.aaData)
        ? table.aaData
        : Array.isArray(response.shgList)
          ? response.shgList
          : [];

      setData(list);
      setFilteredData(list);

      // ========================================================
      // TOTAL RECORDS
      // ========================================================

      const total = Number(
        table.totalElements ??
          response.totalElements ??
          response.iTotalDisplayRecords ??
          response.iTotalRecords ??
          0,
      );

      setTotalRecords(total);

      // ========================================================
      // DISTRICT USER → BLOCK LIST
      // ========================================================

      if (
        userLevel === "DISTRICT" &&
        list.length > 0 &&
        blockList.length === 0
      ) {
        const districtIdFromSHG = list[0].districtDemographyId;

        if (districtIdFromSHG) {
          api
            .get(`/department/fetchBlockByDistrictSRLM/${districtIdFromSHG}`, {
              withCredentials: true,
            })
            .then(async (blockRes) => {
              const { unwrapDataTable } = await import(
                "../../../utils/apiResponse"
              );
              const blocks = unwrapDataTable(blockRes.data).aaData;

              setBlockList(
                blocks.map((b) => ({
                  label: b.demoGraphyNameEnglish,
                  value: b.demoGraphyId,
                })),
              );
            })
            .catch(() => setBlockList([]));
        }
      }
    } catch (error) {
      console.error("Error fetching paginated SHG data:", error);

      setData([]);
      setFilteredData([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // FETCH WHEN PAGE / SEARCH / FILTER CHANGES
  // ============================================================

  useEffect(() => {
    if (!userLevel) return;

    fetchPaginatedSHGData(currentPage, itemsPerPage);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentPage,
    itemsPerPage,
    searchCode,
    statusFilter,
    filterDistrict,
    filterBlock,
    userLevel,
  ]);

  // ============================================================
  // OLD CLIENT SIDE FILTER CODE
  // COMMENTED OUT - NOT DELETED
  // ============================================================

  /*
  useEffect(() => {
    if (!data.length) return;

    let filtered = [...data];

    if (searchCode.trim()) {
      filtered = filtered.filter((item) =>
        item.shgGroupCode
          ?.toString()
          .includes(
            searchCode.trim()
          )
      );
    }

    if (statusFilter !== "All") {
      filtered = filtered.filter((item) => {
        if (
          statusFilter ===
          "Approved"
        )
          return (
            item.isApprovedByBlock ===
              1 &&
            item.isApprovedByDistrict ===
              1 &&
            item.isApprovedByState ===
              1
          );

        if (
          statusFilter ===
          "Approved by Block"
        )
          return (
            item.isApprovedByBlock ===
              1 &&
            item.isApprovedByDistrict ===
              0 &&
            item.isApprovedByState ===
              0
          );

        if (
          statusFilter ===
          "Approved by District"
        )
          return (
            item.isApprovedByBlock ===
              1 &&
            item.isApprovedByDistrict ===
              1 &&
            item.isApprovedByState ===
              0
          );

        if (
          statusFilter ===
          "Pending at Block"
        )
          return (
            item.isApprovedByBlock ===
              0 &&
            item.isApprovedByDistrict ===
              0 &&
            item.isApprovedByState ===
              0
          );

        if (
          statusFilter ===
          "Pending at District"
        )
          return (
            item.isApprovedByBlock ===
              1 &&
            item.isApprovedByDistrict ===
              0 &&
            item.isApprovedByState ===
              0
          );

        if (
          statusFilter ===
          "Pending at State"
        )
          return (
            item.isApprovedByBlock ===
              1 &&
            item.isApprovedByDistrict ===
              1 &&
            item.isApprovedByState ===
              0
          );

        if (
          statusFilter ===
          "Rejected by Block"
        )
          return (
            item.isApprovedByBlock ===
              2 &&
            item.isApprovedByDistrict ===
              0 &&
            item.isApprovedByState ===
              0
          );

        if (
          statusFilter ===
          "Rejected by District"
        )
          return (
            item.isApprovedByBlock ===
              1 &&
            item.isApprovedByDistrict ===
              2 &&
            item.isApprovedByState ===
              0
          );

        if (
          statusFilter ===
          "Rejected by State"
        )
          return (
            item.isApprovedByBlock ===
              1 &&
            item.isApprovedByDistrict ===
              1 &&
            item.isApprovedByState ===
              2
          );

        return true;
      });
    }

    if (filterDistrict) {
      filtered =
        filtered.filter(
          (item) =>
            item.districtDemographyId ==
            filterDistrict
        );
    }

    if (filterBlock) {
      filtered =
        filtered.filter(
          (item) =>
            item.blockDemographyId ==
            filterBlock
        );
    }

    setFilteredData(filtered);
    setCurrentPage(1);
  }, [
    searchCode,
    statusFilter,
    filterDistrict,
    filterBlock,
    userLevel,
    data,
  ]);
  */

  // ============================================================
  // NEW SERVER SIDE PAGINATION VALUES
  // ============================================================

  const currentItems = data;

  const indexOfFirst = (currentPage - 1) * itemsPerPage;

  const totalPages = Math.ceil(totalRecords / itemsPerPage);

  // ============================================================
  // ACTION CLICK
  // ============================================================

  const handleActionClick = (row, action) => {
    setSelectedRow(row);
    setSelectedAction(action);
    setRemark("");
    setShowModal(true);
  };

  // ============================================================
  // EXPORT MAPPING
  // ============================================================

  const exportMapping = [
    {
      label: "District",
      key: "districtName",
    },
    {
      label: "Block",
      key: "blockName",
    },
    {
      label: "SHG Code",
      key: "shgGroupCode",
    },
    {
      label: "SHG Name",
      key: "groupName",
    },
    {
      label: "Bank Name",
      key: "bankName",
    },
    {
      label: "Account Number",
      key: "bankAccountNo",
    },
    {
      label: "Mobile",
      key: "regMobileNo",
    },
    {
      label: "Alternate Mobile Number",
      key: "altMobileNo",
    },
    {
      label: "Status",
      key: "statusText",
    },
    {
      label: "Remark",
      key: "remarkText",
    },
  ];

  // ============================================================
  // EXPORT - FETCH ALL FILTERED DATA
  // ============================================================

  const fetchFullExportData = async () => {
    try {
      const params = {
        iDisplayStart: 0,

        // Large size for export
        iDisplayLength: 2000000000,

        searchBoxVal: searchCode?.trim() || "",

        district: filterDistrict || "",

        block: filterBlock || "",

        localbody: "",

        isApproved: statusFilter === "Approved" ? "Y" : "",
      };

      const res = await api.get("/department/viewSHGData", {
        params,
        withCredentials: true,
      });

      const { unwrapDataTable } = await import("../../../utils/apiResponse");
      const list = unwrapDataTable(res.data).aaData;

      return list.map((row) => ({
        ...row,

        statusText:
          row.isApprovedByBlock === 2
            ? "Rejected by Block"
            : row.isApprovedByDistrict === 2
              ? "Rejected by District"
              : row.isApprovedByState === 2
                ? "Rejected by State"
                : row.isApprovedByState === 1
                  ? "Approved"
                  : row.isApprovedByDistrict === 1
                    ? "Approved by District / Pending at State"
                    : row.isApprovedByBlock === 1
                      ? "Approved by Block / Pending at District"
                      : "Pending at Block",

        remarkText: getLatestRemark(row),
      }));
    } catch (error) {
      console.error("Export fetch failed:", error);

      return [];
    }
  };

  // ============================================================
  // EXCEL EXPORT
  // ============================================================

  const handleExcelExport = async () => {
    setExportLoading("excel");

    try {
      const allRows = await fetchFullExportData();

      const formatted = allRows.map((row, index) => {
        const obj = {
          "S.No": index + 1,
        };

        exportMapping.forEach((mapping) => {
          obj[mapping.label] = row[mapping.key];
        });

        return obj;
      });

      await exportToExcel(formatted, "SHG_Information");
    } finally {
      setExportLoading("");
    }
  };

  // ============================================================
  // PDF EXPORT
  // ============================================================

  const handlePDFExport = async () => {
    setExportLoading("pdf");

    try {
      const allRows = await fetchFullExportData();

      const rows = allRows.map((row, index) => [
        index + 1,
        ...exportMapping.map((mapping) => row[mapping.key]),
      ]);

      const headers = [
        "S.No",
        ...exportMapping.map((mapping) => mapping.label),
      ];

      await exportToPDF(headers, rows, "SHG_Information");
    } finally {
      setExportLoading("");
    }
  };

  // ============================================================
  // SUBMIT APPROVE / REJECT
  // ============================================================

  const handleSubmit = async () => {
    if (!remark.trim() || isSubmitting) {
      return;
    }

    const result = await Swal.fire({
      title: "Confirm",
      text: "Are you sure you want to submit ?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) {
      return;
    }

    setIsSubmitting(true);

    const decision = selectedAction === "approve" ? "Y" : "N";

    const apiBase = process.env.REACT_APP_API_URL;

    const url =
      `${apiBase}/department/updateShg` +
      `?shgCode=${selectedRow.shgGroupCode}` +
      `&approveRemark=${encodeURIComponent(remark)}` +
      `&decision=${decision}`;

    try {
      const updateRes = await api.get(url, {
        withCredentials: true,
      });
      const { normalizeMutationResponse } = await import(
        "../../../utils/apiResponse"
      );
      const mutationResult = normalizeMutationResponse(updateRes.data);
      if (!mutationResult.ok) {
        throw new Error(mutationResult.message || "SHG update failed");
      }

      // ======================================================
      // STATE USER + APPROVE
      // ======================================================

      if (selectedAction === "approve" && userLevel === "STATE") {
        const shgName = selectedRow.groupName
          ? selectedRow.groupName.trim()
          : "";

        const payload = {
          selectedUserType: "shg",
          designation: "shg",
          shgGroupCode: selectedRow.shgGroupCode,

          user: {
            name: shgName,

            mobileNo: selectedRow.regMobileNo || selectedRow.altMobileNo || "",

            emailId: selectedRow.emailId || "",
          },
        };

        await api.post("/department/addDepartmentUser", payload, {
          withCredentials: true,
        });
      }

      // ======================================================
      // REFRESH CURRENT SERVER PAGE
      // ======================================================

      await fetchPaginatedSHGData(currentPage, itemsPerPage);
    } catch (error) {
      console.error("Error:", error);
    }

    setShowModal(false);
    setRemark("");
    setIsSubmitting(false);
    setSelectedRow(null);
    setSelectedAction(null);
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <Container
      fluid
      className="p-4"
      style={{
        backgroundColor: "#fff0f6",
        minHeight: "100vh",
      }}
    >
      <h3
        className="mb-4"
        style={{
          color: "#d63384",
          fontWeight: "bold",
        }}
      >
        SHG Information
      </h3>

      {/* ======================================================
          FILTERS
      ====================================================== */}

      <Row className="mb-3 align-items-center">
        {/* SEARCH */}
        <Col md={3}>
          <InputGroup>
            <Form.Control
              type="text"
              placeholder="Search by SHG Code..."
              value={searchCode}
              onChange={(e) => {
                setSearchCode(e.target.value);

                // Search should start from page 1
                setCurrentPage(1);
              }}
              style={{
                borderColor: "#d63384",
              }}
            />
          </InputGroup>
        </Col>

        {/* STATUS */}
        <Col md={2}>
          <Form.Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);

              setCurrentPage(1);
            }}
            style={{
              borderColor: "#d63384",
              color: "#d63384",
            }}
          >
            <option value="All">All Status</option>

            <option value="Approved">Approved</option>

            <option value="Approved by Block">Approved by Block</option>

            <option value="Approved by District">Approved by District</option>

            <option value="Pending at Block">Pending at Block</option>

            <option value="Pending at District">Pending at District</option>

            <option value="Pending at State">Pending at State</option>

            <option value="Rejected by Block">Rejected by Block</option>

            <option value="Rejected by District">Rejected by District</option>

            <option value="Rejected by State">Rejected by State</option>
          </Form.Select>
        </Col>

        {/* DISTRICT */}
        {userLevel === "STATE" && (
          <Col md={2}>
            <Form.Select
              value={filterDistrict}
              onChange={(e) => {
                setFilterDistrict(e.target.value);

                setFilterBlock("");

                setCurrentPage(1);
              }}
              style={{
                borderColor: "#d63384",
                color: "#d63384",
              }}
            >
              <option value="">Select District</option>

              {districtList.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Form.Select>
          </Col>
        )}

        {/* BLOCK */}
        {(userLevel === "STATE" || userLevel === "DISTRICT") && (
          <Col md={2}>
            <Form.Select
              value={filterBlock}
              onChange={(e) => {
                setFilterBlock(e.target.value);

                setCurrentPage(1);
              }}
              style={{
                borderColor: "#d63384",
                color: "#d63384",
              }}
            >
              <option value="">Select Block</option>

              {blockList.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </Form.Select>
          </Col>
        )}

        {/* CLEAR */}
        <Col md={1}>
          <Button
            variant="outline-danger"
            onClick={() => {
              setSearchCode("");

              setStatusFilter("All");

              setFilterDistrict("");

              setFilterBlock("");

              setCurrentPage(1);

              if (userLevel === "STATE") {
                setBlockList([]);
              }
            }}
          >
            Clear
          </Button>
        </Col>

        {/* EXPORT */}
        <Col md="auto" className="d-flex align-items-center">
          <img
            src={`${IMAGE_BASE_URL}/images/excel.png`}
            alt="Export Excel"
            style={{
              cursor: "pointer",
              height: 40,
              marginRight: 20,
            }}
            onClick={handleExcelExport}
          />

          <img
            src={`${IMAGE_BASE_URL}/images/pdf.png`}
            alt="Export PDF"
            style={{
              cursor: "pointer",
              height: 40,
            }}
            onClick={handlePDFExport}
          />
        </Col>
      </Row>

      {/* ======================================================
          ROW FILTER
      ====================================================== */}

      <div className="d-flex justify-content-start mb-3">
        <Form.Select
          value={itemsPerPage}
          onChange={(e) => {
            setItemsPerPage(Number(e.target.value));
            setCurrentPage(1);
          }}
          style={{
            width: "135px",
            borderColor: "#d63384",
            color: "#333",
          }}
        >
          <option value={5}>5 rows</option>
          <option value={10}>10 rows</option>
          <option value={20}>20 rows</option>
          <option value={50}>50 rows</option>
        </Form.Select>
      </div>

      {/* ======================================================
          TABLE
      ====================================================== */}

      {loading ? (
        <div className="text-center mt-5">
          <Spinner animation="border" variant="danger" />
        </div>
      ) : (
        <div
          style={{
            overflowX: "auto",
          }}
        >
          <Table
            bordered
            hover
            responsive
            style={{
              borderColor: pinkTheme.borderColor,
            }}
          >
            <thead style={pinkTheme}>
              <tr>
                <th>S.No.</th>
                <th>District</th>
                <th>Block</th>
                <th>SHG Group Code</th>
                <th>SHG Name</th>
                <th>Bank Name</th>
                <th>Account Number</th>
                <th>Mobile Number</th>
                <th>Alternate Mobile Number</th>
                <th>Status</th>
                <th>Remark</th>
                <th
                  style={{
                    width: "160px",
                  }}
                >
                  Action
                </th>

                <th>View Member</th>
                <th>View Details</th>
              </tr>
            </thead>

            <tbody>
              {currentItems.length > 0 ? (
                currentItems.map((row, index) => (
                  <tr key={row.id || row.shgGroupCode || index}>
                    {/* SERVER SIDE S.NO. */}
                    <td>{indexOfFirst + index + 1}</td>

                    <td>{row.districtName || "-"}</td>

                    <td>{row.blockName || "-"}</td>

                    <td>{row.shgGroupCode || "-"}</td>

                    <td>{row.groupName || "-"}</td>

                    <td>{row.bankName || "-"}</td>

                    <td>{row.bankAccountNo || "-"}</td>

                    <td>{row.regMobileNo || "-"}</td>

                    <td>{row.altMobileNo || "-"}</td>

                    <td>
                      {row.isApprovedByBlock === 2
                        ? "❌ Rejected by Block"
                        : row.isApprovedByDistrict === 2
                          ? "❌ Rejected by District"
                          : row.isApprovedByState === 2
                            ? "❌ Rejected by State"
                            : row.isApprovedByState === 1
                              ? "✅ Approved"
                              : row.isApprovedByDistrict === 1
                                ? "Approved by District / Pending at State"
                                : row.isApprovedByBlock === 1
                                  ? "Approved by Block / Pending at District"
                                  : "⏳ Pending at Block"}
                    </td>

                    <td>{getLatestRemark(row)}</td>

                    {/* ACTION */}
                    <td
                      style={{
                        width: "160px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {renderActionButtons(row, userLevel)}
                    </td>

                    {/* VIEW */}
                    <td className="text-center">
                      <FaEye
                        style={{
                          cursor: "pointer",
                          color: "#d63384",
                          fontSize: "18px",
                        }}
                        title="View SHG Details"
                        onClick={async () => {
                          try {
                            const res = await api.get(
                              `/department/fetchSRLMSHGsMemberInformation`,
                              {
                                params: {
                                  shgGroupCode: row.shgGroupCode,
                                },
                                withCredentials: true,
                              },
                            );

                            const { unwrapApiResponse } = await import(
                              "../../../utils/apiResponse"
                            );
                            // dual-read: envelope.data[] or legacy bare array
                            let memberData = [];
                            try {
                              const payload = unwrapApiResponse(res.data);
                              if (Array.isArray(payload)) {
                                memberData = payload;
                              } else if (payload?.memberList) {
                                memberData = payload.memberList;
                              } else if (Array.isArray(res.data)) {
                                memberData = res.data;
                              }
                            } catch {
                              memberData = Array.isArray(res.data)
                                ? res.data
                                : res.data?.memberList || [];
                            }

                            if (memberData.length === 0) {
                              alert("No member data found for this SHG.");

                              return;
                            }

                            setSelectedShgData(memberData);

                            setShowMemberModal(true);
                          } catch (err) {
                            console.error(
                              "Error fetching SHG member data:",
                              err,
                            );

                            alert(
                              "Failed to fetch SHG member details. Please try again.",
                            );
                          }
                        }}
                      />
                    </td>
                  <td className="text-center">
  <FaEye
    style={{
      cursor: "pointer",
      color: "#d63384",
      fontSize: "18px",
    }}
    title="View Approval Details"
    onClick={() => {
      // Store only clicked SHG row
      setSelectedSHGRow(row);

      // Open modal
      setShowSHGModal(true);
    }}
  />
</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="13" className="text-center text-muted">
                    No SHG data found
                  </td>
                </tr>
              )}
            </tbody>
          </Table>

          {/* ==================================================
              PAGINATION
          ================================================== */}

          {totalPages > 1 && (
            <div className="d-flex justify-content-center mt-4">
              <Pagination className="custom-pagination">
                {/* FIRST */}
                <Pagination.First
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                />

                {/* PREVIOUS */}
                <Pagination.Prev
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPage === 1}
                />

                {/* PAGE NUMBERS */}
                {Array.from(
                  {
                    length: totalPages,
                  },
                  (_, i) => i + 1,
                )
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1),
                  )
                  .map((page, index, arr) => (
                    <React.Fragment key={page}>
                      {index > 0 && arr[index - 1] !== page - 1 && (
                        <Pagination.Ellipsis disabled />
                      )}

                      <Pagination.Item
                        active={page === currentPage}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </Pagination.Item>
                    </React.Fragment>
                  ))}

                {/* NEXT */}
                <Pagination.Next
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                  }
                  disabled={currentPage === totalPages}
                />

                {/* LAST */}
                <Pagination.Last
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                />
              </Pagination>
            </div>
          )}

          {/* ==================================================
              RECORD COUNT
          ================================================== */}

          <div className="text-center mt-2 text-muted">
            Showing {totalRecords === 0 ? 0 : indexOfFirst + 1} to{" "}
            {Math.min(indexOfFirst + currentItems.length, totalRecords)} of{" "}
            {totalRecords} records
          </div>
        </div>
      )}

      {/* ======================================================
          APPROVE / REJECT MODAL
      ====================================================== */}

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header
          closeButton
          style={{
            backgroundColor: "#ffd6e8",
            color: "#d63384",
            fontWeight: "bold",
          }}
        >
          <Modal.Title>
            {selectedAction === "approve"
              ? "Approve SHG Request"
              : "Reject SHG Request"}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form.Group>
            <Form.Label>Enter Remark</Form.Label>

            <Form.Control
              as="textarea"
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Type your remark here..."
              style={{
                borderColor: "#d63384",
              }}
            />
          </Form.Group>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Cancel
          </Button>

          <Button
            style={{
              backgroundColor: "#ff66a3",
              border: "none",
            }}
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Submitting..." : "Submit"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ======================================================
          SHG MEMBER MODAL
      ====================================================== */}

      <Modal
        show={showMemberModal}
        onHide={() => setShowMemberModal(false)}
        size="xl"
        centered
        dialogClassName="custom-modal-width"
      >
        <Modal.Header
          closeButton
          style={{
            backgroundColor: "#ffd6e8",
            color: "#d63384",
            fontWeight: "bold",
          }}
        >
          <Modal.Title>SHG Member Details</Modal.Title>
        </Modal.Header>

        <Modal.Body
          style={{
            maxHeight: "50vh",
            overflowY: "auto",
          }}
        >
          {selectedShgData.length > 0 ? (
            <div
              style={{
                overflowX: "auto",
              }}
            >
              <Table
                bordered
                hover
                responsive
                style={{
                  borderColor: "#f8c1d9",
                  minWidth: "1000px",
                }}
              >
                <thead
                  style={{
                    backgroundColor: "#ffe6f0",
                    color: "#d63384",
                  }}
                >
                  <tr>
                    <th>S.No.</th>

                    <th>Member Name</th>

                    <th>Bank Name</th>

                    <th>Branch Name</th>

                    <th>IFSC Code</th>

                    <th>Account No.</th>

                    <th>Belonging Name</th>

                    <th>Gender</th>

                    <th>Social Category</th>

                    <th>Religion</th>

                    <th>Designation</th>

                    <th
                      style={{
                        minWidth: "100px",
                      }}
                    >
                      DOB
                    </th>

                    <th
                      style={{
                        minWidth: "100px",
                      }}
                    >
                      Joining Date
                    </th>

                    <th>Aadhar</th>

                    <th>Samagra</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedShgData.map((member, index) => (
                    <tr key={member.id || index}>
                      <td>{index + 1}</td>

                      <td>{member.memberName}</td>

                      <td>{member.bankName}</td>

                      <td>{member.branchName}</td>

                      <td>{member.ifscCode}</td>

                      <td>{member.acNo}</td>

                      <td>{member.belongingName}</td>

                      <td>{member.gender}</td>

                      <td>{member.socialCategory}</td>

                      <td>{member.religion}</td>

                      <td>{member.leader}</td>

                      <td
                        style={{
                          whiteSpace: "nowrap",
                        }}
                      >
                        {member.dob}
                      </td>

                      <td
                        style={{
                          whiteSpace: "nowrap",
                        }}
                      >
                        {member.shgJoiningDate}
                      </td>

                      <td>{member.isAdhar}</td>

                      <td>{member.isSamagra}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          ) : (
            <p>No member data available</p>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowMemberModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
      {/* ======================================================
          SHG Approval officer Details
      ====================================================== */}

     <Modal
  show={showSHGModal}
  onHide={() => {
    setShowSHGModal(false);
    setSelectedSHGRow(null);
  }}
        size="xl"
        centered
        dialogClassName="custom-modal-width"
      >
        {/* Modal Header */}
        <Modal.Header
          closeButton
          className="border-b border-pink-200 px-5 py-3"
          style={{
            backgroundColor: "#ffd6e8",
            color: "#d63384",
            fontWeight: "bold",
          }}
        >
          <Modal.Title
            id="shg-details-modal-title"
            className="text-xl font-semibold"
            style={{ color: "#d63384" }}
          >
            SHG Approval Officers Details
          </Modal.Title>
        </Modal.Header>

        {/* Modal Body */}
        <Modal.Body
          className="bg-white p-2 sm:p-4"
          style={{
            maxHeight: "75vh",
            overflowY: "auto",
          }}
        >
          {loading ? (
            <div className="flex min-h-[250px] items-center justify-center">
              <span className="text-sm font-medium text-pink-600">
                Loading SHG details...
              </span>
            </div>
          ) : (
            <div className="w-full">
              {/* Table Scroll Container */}
              <div
                className="w-full overflow-auto rounded-md border"
                style={{
                  maxHeight: "65vh",
                  border: "1px solid #f8c1d9",
                }}
              >
                <table
                  bordered
                  hover
                  responsive
                  style={{
                    borderColor: "#f8c1d9",
                    minWidth: "1000px",
                  }}
                >
                  {/* Table Header */}
                  <thead
                    style={{
                      backgroundColor: "#ffffff",
                      color: "#d63384",
                      borderWidth: "1px",
                    }}
                  >
                    {/* Main Header */}
                    <tr>
                      <th
                        rowSpan={2}
                        style={{
                          borderWidth: "1px",
                        }}
                        className="px-3 py-3"
                      >
                        S.No.
                      </th>

                      <th
                        rowSpan={2}
                        style={{
                          borderWidth: "1px",
                        }}
                        className="px-3 py-3"
                      >
                        SHG Group Code
                      </th>

                      <th
                        rowSpan={2}
                        style={{
                          borderWidth: "1px",
                        }}
                        className="px-3 py-3"
                      >
                        SHG Name
                      </th>

                      <th
                        rowSpan={2}
                        style={{
                          borderWidth: "1px",
                        }}
                        className="px-3 py-3"
                      >
                        Registration Date
                      </th>
                    </tr>

                    {/* Sub Header */}
                    <tr>
                      {[
                        "Block Officer Name",
                        "Block Officer Designation",
                        "Officer Contact Number",
                        "Block Approved Date",
                        "District Officer Name",
                        "District Officer Designation",
                        "Officer Contact Number",
                        "District Approved Date",
                      ].map((heading, index) => (
                        <th
                          key={index}
                          style={{
                            borderWidth: "1px",
                          }}
                          className="px-3 py-3"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  {/* Table Body */}
                <tbody>
  {selectedSHGRow ? (
    [selectedSHGRow].map((shg, index) => {
                        // Existing approval logic
                        const blockApproved = isApprovalDone(
                          shg.isApprovedByBlock,
                        );

                        const districtApproved = isApprovalDone(
                          shg.isApprovedByDistrict,
                        );

                        // Existing API fields
                        const blockName = shg.blockOfficerName;
                        const blockDesignation = shg.blockOfficerDesignation;

                        const districtName = shg.districtOfficerName;
                        const districtDesignation =
                          shg.districtOfficerDesignation;

                        const rowIndex = filteredData.findIndex(
  (item) => item.shgGroupCode === shg.shgGroupCode
);

const serialNumber =
  (currentPage - 1) * itemsPerPage +
  (rowIndex >= 0 ? rowIndex : 0) + 1;

                        return (
                          <tr
                            key={shg.demographyid || shg.shgGroupCode || index}
                            className="odd:bg-white even:bg-pink-50/50 hover:bg-pink-100/60 transition-colors"
                          >
                            {/* S.No. */}
                            <td
                              style={{
                                borderWidth: "1px",
                              }}
                              className="px-3 py-3"
                            >
                              {serialNumber}
                            </td>

                            {/* SHG Code */}
                            <td
                              style={{
                                borderWidth: "1px",
                              }}
                              className="px-3 py-3"
                            >
                              {shg.shgGroupCode || shg.regShgGroupCode || "—"}
                            </td>

                            {/* SHG Name */}
                            <td
                              style={{
                                borderWidth: "1px",
                              }}
                              className="px-3 py-3"
                            >
                              {shg.groupName ||
                                shg.shgGroupNameRegistration ||
                                "—"}
                            </td>

                            {/* Registration Date */}
                            <td
                              className="whitespace-nowrap px-3 py-3 text-gray-600"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {formatDateOnly(shg.registrationDate)}
                            </td>

                            {/* BLOCK LEVEL DETAILS */}

                            {/* Block Officer Name */}
                            <td
                              className=" px-3 py-3 font-medium text-gray-800"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {blockApproved ? (
                                blockName || "—"
                              ) : (
                                <span className="inline-flex rounded-full bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-700">
                                  Pending Approval
                                </span>
                              )}
                            </td>

                            {/* Block Officer Designation */}
                            <td
                              className="px-3 py-3 text-gray-600"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {blockApproved ? blockDesignation || "—" : "—"}
                            </td>

                            {/* Block Contact Number */}
                            <td
                              className="whitespace-nowrap  px-3 py-3 text-gray-700"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {blockApproved
                                ? shg.blockOfficerContactNumber || "—"
                                : "—"}
                            </td>

                            {/* Block Approved Date */}
                            <td
                              className="whitespace-nowrap  px-3 py-3 text-gray-600"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {blockApproved
                                ? formatDateOnly(shg.approvedByBlockDate)
                                : "—"}
                            </td>

                            {/* DISTRICT LEVEL DETAILS */}

                            {/* District Officer Name */}
                            <td
                              className="px-3 py-3 font-medium text-gray-800"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {districtApproved ? (
                                districtName || "—"
                              ) : (
                                <span className="inline-flex rounded-full bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-700">
                                  Pending Approval
                                </span>
                              )}
                            </td>

                            {/* District Officer Designation */}
                            <td
                              className=" px-3 py-3 text-gray-600"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {districtApproved
                                ? districtDesignation || "—"
                                : "—"}
                            </td>

                            {/* District Contact Number */}
                            <td
                              className="whitespace-nowrap px-3 py-3 text-gray-700"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {districtApproved
                                ? shg.districtOfficerContactNumber || "—"
                                : "—"}
                            </td>

                            {/* District Approved Date */}
                            <td
                              className="whitespace-nowrap px-3 py-3 text-gray-600"
                              style={{
                                borderWidth: "1px",
                              }}
                            >
                              {districtApproved
                                ? formatDateOnly(shg.approvedByDistrictDate)
                                : "—"}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={12}
                          className=" px-4 py-10 text-center text-sm text-pink-700 "
                          style={{
                            borderWidth: "1px",
                          }}
                        >
                          No SHG records available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Modal.Body>

        {/* Modal Footer */}
        {/* Modal Footer */}
<Modal.Footer className="border-t border-pink-100 bg-white px-5 py-3">
  <Button
    variant="secondary"
    onClick={() => {
      setShowSHGModal(false);
      setSelectedSHGRow(null);
    }}
  >
    Close
  </Button>
</Modal.Footer>
      </Modal>

      {/* ======================================================
          EXPORT LOADING MODAL
      ====================================================== */}

      <Modal show={exportLoading !== ""} centered backdrop="static">
        <Modal.Body className="text-center py-4">
          <Spinner animation="border" variant="danger" />

          <div className="fw-bold mt-2">
            {exportLoading === "excel" && "Preparing Excel..."}

            {exportLoading === "pdf" && "Preparing PDF..."}
          </div>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default Shginformation;
