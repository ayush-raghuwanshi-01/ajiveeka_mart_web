import React, { useCallback, useMemo, useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData} from "../../../hooks/usePaginatedData";
import {
  fetchActivityList,
  fetchAllActivitiesForExport,
  selectManageActivityState,
} from "../../../features/ManageActivity/ManageActivitySlice";

/** Safe getter */
const safe = (fn, fallback = "") => {
  try {
    const v = fn();
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

/** Map API → Table row */
const mapApiItemToRow = (item) => ({
  sno: item?.id ?? "",
  activityName: item?.activityName ?? "",
  status: item?.status ?? "",
  __raw: item,
});

const ManageActivity = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const activityState = useSelector(selectManageActivityState);

  const [refreshFlag, setRefreshFlag] = useState(0);
  const firstRun = useRef(true);

  /** Filters */
  const [filterStatus, setFilterStatus] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  /** Fetch API function */
  const fetchActivitiesApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const params = {
        search,
        sortField,
        sortOrder,
        page,
        pageSize,
        status: filterStatus,
        categoryId: filterCategory,
      };
      const response = await dispatch(fetchActivityList(params)).unwrap();
      return {
        data: (response.data || []).map(mapApiItemToRow),
        totalRecords: response.totalRecords,
      };
    },
    [dispatch, filterStatus, filterCategory]
  );

  /** Export full data */
  const fetchFullExportApi = useCallback(async () => {
    const params = {
      search: "",
      sortField: "activityName",
      sortOrder: "asc",
      page: 1,
      pageSize: 1000000,
      status: filterStatus,
      categoryId: filterCategory,
    };
    const response = await dispatch(fetchAllActivitiesForExport(params)).unwrap();
    return (response || []).map(mapApiItemToRow);
  }, [dispatch, filterStatus, filterCategory]);

  /** Paginated Table Hook */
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
  } = usePaginatedData(fetchActivitiesApi, "activityName", fetchFullExportApi);

  /** Prevent duplicate fetch on mount */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setFilters((prev) => ({ ...prev, refreshFlag }));
  }, [refreshFlag, setFilters]);

  /** Columns */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "Activity Name", accessor: "activityName", sortable: true },
      {
        header: "Status",
        accessor: "status",
      },
      {
        header: "Action",
        accessor: "action",
        render: (row) => (
          <button
            className="btn btn-pink btn-sm"
            onClick={() => navigate("/admin/addActivity", { state: { activity: row.__raw } })}
          >
            Edit
          </button>
        ),
      },
    ],
    [currentPage, pageSize, navigate]
  );

  /** Export Mapping */
  const exportMapping = useMemo(
    () => [
      { label: "Activity Name", key: "activityName" },
      { label: "Status", key: "status" },
    ],
    []
  );

  // /** Filter Config */
  // const filterConfig = useMemo(
  //   () => ({
  //     status: {
  //       label: "Status",
  //       type: "dropdown",
  //       options: [
  //         { label: "All", value: "" },
  //         { label: "Active", value: "Active" },
  //         { label: "Inactive", value: "Inactive" },
  //       ],
  //       value: filterStatus,
  //       onChange: setFilterStatus,
  //     },
  //     category: {
  //       label: "Category",
  //       type: "dropdown",
  //       options: [], // Can populate with category list from API
  //       value: filterCategory,
  //       onChange: setFilterCategory,
  //     },
  //   }),
  //   [filterStatus, filterCategory]
  // );

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Manage Activity" />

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
          addButton: {
            label: "Add Activity",
            onClick: () => navigate("/admin/addActivity"),
          },
          //filters: filterConfig,
          // filterableColumns: ["status", "category"],
        }}
        export={{
          mapping: exportMapping,
          fileName: "Manage_Activity_List",
          fetchFullData,
        }}
      />
    </div>
  );
};

export default ManageActivity;
