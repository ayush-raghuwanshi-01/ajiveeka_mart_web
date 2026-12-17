import React, {
  useCallback,
  useMemo,
  useEffect,
  useState,
  useRef,
  useContext,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";
import { AuthContext } from "../../../context/AuthContext";
import {
  fetchDepartmentUsers,
  fetchDistrictDemography,
  updateUserActiveStatus,
  selectUpdateStatusLoading,
} from "../../../features/department/departmentSlice";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
/** Safe getter */
const safe = (fn, fallback = "-") => {
  try {
    const v = fn();
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

/** Map API → Table row */
const mapApiItemToRow = (item) => {
  const user = item?.user ?? {};
  const office = item?.office ?? {};
  const location = office?.location ?? {};

  return {
    sno: item?.index ?? "",
    district: safe(() => location.district.demoGraphyNameEnglish),
    block: safe(() => location.block.demoGraphyNameEnglish),
    localBody: safe(() => location.localBody.demoGraphyNameEnglish),
    educationalBlock: safe(() => location.educationBlock.demoGraphyNameEnglish),
    username: user?.username ?? "-",
    name: user?.name ?? "-",
    email: user?.emailId ?? "-",
    mobile: user?.mobileNo ?? "-",
    department: safe(() => office.subDepartment.subDepartmentNameEnglish),
    // designation: item?.designation ?? "-",
    designation:
      item?.designation && item.designation.trim() !== ""
        ? item.designation
        : "-",

    status: user?.status ?? "-",
    __raw: item,
  };
};

const OfficerInformation = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const updateStatusLoading = useSelector(selectUpdateStatusLoading);
  const { user } = useContext(AuthContext);

  const BASE_URL = process.env.REACT_APP_API_URL;

  const demography = JSON.parse(localStorage.getItem("demography") || "{}");
  const demographyType = demography?.demographyTypeName;
  const isDistrict = demographyType === "District";
  const isAdmin = demographyType === "State";

  const districtIdForDistrictUser = Number(user?.demography);

  /** Prevent double fetch */
  const [refreshFlag, setRefreshFlag] = useState(0);
  const firstRun = useRef(true);
  const skipRefresh = useRef(false);

  /** Filters */
  const [districtList, setDistrictList] = useState([]);
  const [blockList, setBlockList] = useState([]);
  const [filterDistrict, setFilterDistrict] = useState("");
  const [filterBlock, setFilterBlock] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  /** Load districts (Admin) */
  useEffect(() => {
    if (!isAdmin) return;

    dispatch(fetchDistrictDemography())
      .unwrap()
      .then((res) => {
        setDistrictList(
          (res || []).map((d) => ({
            label: d.demoGraphyNameEnglish,
            value: d.demoGraphyId,
          })),
        );
      })
      .catch(() => setDistrictList([]));
  }, [dispatch, isAdmin]);

  /** Load blocks (District user) */
  useEffect(() => {
    if (!isDistrict || !districtIdForDistrictUser) return;

    const fetchBlocks = async () => {
      try {
        const res = await fetch(
          `${BASE_URL}/department/fetchBlockByDistrictSRLM/${districtIdForDistrictUser}`,
        );
        const data = await res.json();
        const { unwrapDataTable } = await import("../../../utils/apiResponse");
        setBlockList(
          unwrapDataTable(data).aaData.map((b) => ({
            label: b.demoGraphyNameEnglish,
            value: b.demoGraphyId,
          })),
        );
      } catch {
        setBlockList([]);
      }
    };

    fetchBlocks();
  }, [isDistrict, districtIdForDistrictUser, BASE_URL]);

  /** Paginated Fetch */
  const fetchDepartmentUsersApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const response = await dispatch(
        fetchDepartmentUsers({
          search,
          sortField,
          sortOrder,
          page,
          pageSize,
          district: isAdmin ? filterDistrict : "",
          block: isDistrict ? filterBlock : "",
          status: filterStatus || "",
        }),
      ).unwrap();

      return {
        data: (response.data || []).map(mapApiItemToRow),
        totalRecords: response.totalRecords,
      };
    },
    [dispatch, filterDistrict, filterBlock, filterStatus, isAdmin, isDistrict],
  );

  /** Export */
  const fetchFullExportApi = useCallback(async () => {
    const response = await dispatch(
      fetchDepartmentUsers({
        page: 1,
        pageSize: 1000000,
        district: isAdmin ? filterDistrict : "",
        block: isDistrict ? filterBlock : "",
        status: filterStatus || "",
      }),
    ).unwrap();

    return (response.data || []).map(mapApiItemToRow);
  }, [
    dispatch,
    filterDistrict,
    filterBlock,
    filterStatus,
    isAdmin,
    isDistrict,
  ]);

  /** Table Hook */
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
  } = usePaginatedData(fetchDepartmentUsersApi, "name", fetchFullExportApi);

  /** Avoid duplicate refresh */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }

    if (skipRefresh.current) {
      skipRefresh.current = false;
      return;
    }

    setFilters((prev) => ({ ...prev, refreshFlag }));
  }, [refreshFlag, setFilters]);

  /** Toggle Status */
  const handleToggleStatus = async (row) => {
    if (!row || updateStatusLoading) return;

    const currentStatus = row.status;
    const username = row.__raw?.user?.username;
    if (!username) return;

    const newStatus = currentStatus === "Active" ? "InActive" : "Active";

    // if (!window.confirm(`Do you want to ${newStatus} this user?`)) return;

    const confirmMessage = `Do you want to ${newStatus} this user?`;

    const result = await Swal.fire({
      title: "Confirm",
      text: confirmMessage,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) return;
    
    try {
      const res = await dispatch(
        updateUserActiveStatus({
          username,
          status: row.status,
        }),
      ).unwrap();

      row.status = newStatus;

      if (res?.successMessage) {
        alert(res.successMessage);
      }

      skipRefresh.current = true;
      setRefreshFlag((prev) => prev + 1);

      await fetchDepartmentUsersApi({
        search,
        sortField,
        sortOrder,
        page: currentPage,
        pageSize,
      });
    } catch (err) {
      console.error("Status update failed:", err);
      alert(err?.message || "Something went wrong");
    }
  };
  useEffect(() => {
    setPageSize(10);
  }, [setPageSize]);

  /** Columns */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "District", accessor: "district", sortable: true },
      { header: "Block", accessor: "block", sortable: true },
      { header: "Username", accessor: "username" },
      { header: "Name", accessor: "name", sortable: true },
      { header: "Email", accessor: "email" },
      { header: "Mobile", accessor: "mobile" },
      { header: "Designation", accessor: "designation" },
      { header: "Status", accessor: "status" },
      {
        header: "Action",
        accessor: "action",
        render: (row) => (
          <button
            className="btn-lightpink"
            onClick={() => handleToggleStatus(row)}
            disabled={updateStatusLoading}
          >
            {row.status === "Active" ? "Inactive" : "Active"}
          </button>
        ),
      },
    ],
    [currentPage, pageSize, handleToggleStatus, updateStatusLoading],
  );

  /** Filters */
  const filterConfig = useMemo(() => {
    const filters = {
      status: {
        label: "Status",
        type: "dropdown",
        options: [
          { label: "Active", value: "Active" },
          { label: "Inactive", value: "Inactive" },
        ],
        value: filterStatus,
        onChange: setFilterStatus,
      },
    };

    if (isAdmin) {
      filters.district = {
        label: "District",
        type: "dropdown",
        options: districtList,
        value: filterDistrict,
        onChange: setFilterDistrict,
      };
    }

    if (isDistrict) {
      filters.block = {
        label: "Block",
        type: "dropdown",
        options: blockList,
        value: filterBlock,
        onChange: setFilterBlock,
      };
    }

    return filters;
  }, [
    isAdmin,
    isDistrict,
    districtList,
    blockList,
    filterDistrict,
    filterBlock,
    filterStatus,
  ]);

  /** Export Mapping */
  const exportMapping = [
    { label: "District", key: "district" },
    { label: "Block", key: "block" },
    // { label: "Local Body", key: "localBody" },
    // { label: "Educational Block", key: "educationalBlock" },
    { label: "Username", key: "username" },
    { label: "Name", key: "name" },
    { label: "Email ID", key: "email" },
    { label: "Mobile Number", key: "mobile" },
    { label: "Department", key: "department" },
    { label: "Designation", key: "designation" },
    { label: "Status", key: "status" },
  ];

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Officers Information" />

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
          addButton:
            demographyType === "Block"
              ? null
              : {
                  label: "Add Officer",
                  onClick: () => navigate("/admin/addDepartmentUser"),
                },
          filters: filterConfig,
          filterableColumns: isAdmin
            ? ["district", "status"]
            : ["block", "status"],
        }}
        filters={filterConfig}
        export={{
          mapping: exportMapping,
          fileName: "Officers_List",
          fetchFullData,
        }}
      />
    </div>
  );
};

export default OfficerInformation;
