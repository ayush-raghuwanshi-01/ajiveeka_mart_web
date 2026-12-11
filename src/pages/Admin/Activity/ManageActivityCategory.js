import React, { useCallback, useMemo, useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";
import {
  fetchActivityCategoryList,
  fetchAllActivityCategories,
} from "../../../features/ManageActivityCategory/ManageActivityCategorySlice";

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
  categoryName: item?.categoryName ?? "",
  status: item?.status ?? "",
  __raw: item,
});

const ManageActivityCategory = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const categoriesState = useSelector((state) => state.activityCategory);

  const [refreshFlag, setRefreshFlag] = useState(0);
  const firstRun = useRef(true);

  /** Filters */
  const [filterStatus, setFilterStatus] = useState("");

  /** Fetch paginated API */
  const fetchCategoriesApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const params = { search, sortField, sortOrder, page, pageSize, status: filterStatus };
      const response = await dispatch(fetchActivityCategoryList(params)).unwrap();
      return {
        data: (response.data || []).map(mapApiItemToRow),
        totalRecords: response.totalRecords,
      };
    },
    [dispatch, filterStatus]
  );

  /** Fetch full data for export */
  const fetchFullExportApi = useCallback(async () => {
    const params = {
      search: "",
      sortField: "categoryName",
      sortOrder: "asc",
      page: 1,
      pageSize: 1000000,
      status: filterStatus,
    };
    const response = await dispatch(fetchAllActivityCategories(params)).unwrap();
    return (response || []).map(mapApiItemToRow);
  }, [dispatch, filterStatus]);

  /** Paginated table hook */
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
  } = usePaginatedData(fetchCategoriesApi, "categoryName", fetchFullExportApi);

  /** Prevent duplicate fetch on mount */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setFilters((prev) => ({ ...prev, refreshFlag }));
  }, [refreshFlag, setFilters]);

  /** Table columns */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "Category Name", accessor: "categoryName", sortable: true },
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
            onClick={() =>
              navigate("/admin/addCategory", { state: { category: row.__raw } })
            }
          >
            Edit
          </button>
        ),
      },
    ],
    [currentPage, pageSize, navigate]
  );

  /** Export mapping */
  const exportMapping = useMemo(
    () => [
      { label: "Category Name", key: "categoryName" },
      { label: "Status", key: "status" },
    ],
    []
  );

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Manage Activity Category" />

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
            label: "Add Category",
            onClick: () => navigate("/admin/addCategory"),
          },
        }}
        export={{
          mapping: exportMapping,
          fileName: "Activity_Category_List",
          fetchFullData,
        }}
      />
    </div>
  );
};

export default ManageActivityCategory;
