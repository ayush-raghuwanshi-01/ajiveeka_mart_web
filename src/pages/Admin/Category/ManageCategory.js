import React, { useCallback, useMemo, useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";

import {
  fetchCategories,
  fetchAllCategories,
  selectManageCategoryState,
} from "../../../features/manageCategory/manageCategorySlice";

/** Safe getter */
const safe = (fn, fallback = "") => {
  try {
    return fn() ?? fallback;
  } catch {
    return fallback;
  }
};

/** Map API → Table row */
const mapApiItemToRow = (item) => ({
  id: item?.id ?? "",
  sno: item?.index ?? "",
  categoryName: item?.categoryName ?? "",
  orderBy: item?.orderBy ?? "",
  categorySubCategory: item?.categorySubCategory ?? "",
  isEnabled: item?.isEnabled ?? "",
  __raw: item,
});

const ManageCategory = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const categoryState = useSelector(selectManageCategoryState);

  const [refreshFlag, setRefreshFlag] = useState(0);
  const firstRun = useRef(true);




  /** Fetch paginated categories */
  const fetchCategoriesApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize, filters }) => {
      const params = {
        search,
        sortField,
        sortOrder,
        page,
        pageSize,
        parentId: safe(() => filters.categorySubCategory, ""), // Parent / Child
        isEnabled: safe(() => filters.isEnabled, ""),
      };

      const response = await dispatch(fetchCategories(params)).unwrap();

      return {
        data: (response.data || []).map(mapApiItemToRow),
        totalRecords: response.totalRecords ?? 0,
      };
    },
    [dispatch]
  );

  /** Fetch full export data */
  const fetchFullExportApi = useCallback(async ({ filters } = {}) => {
    console.log("EXPORT FILTERS:", filters);
    const params = {
      search: "",
      sortField: "categoryName",
      sortOrder: "asc",
      page: 1,
      pageSize: 1000000,
      parentId: safe(() => filters?.categorySubCategory, ""),
      isEnabled: safe(() => filters?.isEnabled, ""),
    };

    console.log("EXPORT PARAMS:", params);
    const response = await dispatch(fetchAllCategories(params)).unwrap();
    return (response || []).map(mapApiItemToRow);
  }, [dispatch]);

  /** Pagination hook */
  const {
    data,
    allData,
    search,
    setSearch,
    filters,
    setFilters,
    sortField,
    sortOrder,
    handleSort,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    totalRecords,
    loading,
    fetchFullData,
  } = usePaginatedData(fetchCategoriesApi, "categoryName", fetchFullExportApi);

  /** Refresh effect */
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
      { header: "Order By", accessor: "orderBy", sortable: true },
      { header: "Category Type", accessor: "categorySubCategory", sortable: true },
      {
        header: "Status",
        accessor: "isEnabled",
      },
      {
        header: "Action",
        accessor: "action",
        render: (row) => (
          <button
            className="btn btn-pink btn-sm"
            onClick={() =>
              navigate("/admin/addProductCategory", { state: { category: row.__raw } })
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
      { label: "Category Type", key: "categorySubCategory" },
      { label: "Status", key: "isEnabled" },
    ],
    []
  );

  /** Filters */
  const filterConfig = useMemo(
    () => ({
      categorySubCategory: {
        label: "Category Type",
        type: "dropdown",
        options: [
          { label: "Parent", value: "parent" }, // Fixed case
          { label: "Child", value: "child" },   // Fixed case
        ],
        value: safe(() => filters.categorySubCategory, ""),
        onChange: (val) => setFilters((prev) => ({ ...prev, categorySubCategory: val })),
      },

    }),
    [filters, setFilters]
  );

  const fetchFullDataWithFilters = useCallback(async () => {
  console.log("EXPORT FILTERS:", filters);

  const params = {
    search: search || "",
    sortField: sortField || "categoryName",
    sortOrder: sortOrder || "asc",
    page: 1,
    pageSize: 1000000,

    parentId: filters?.categorySubCategory || "",
    isEnabled: filters?.isEnabled || "",
  };

  console.log("EXPORT PARAMS:", params);

  const response = await dispatch(fetchAllCategories(params)).unwrap();

  return (response || []).map(mapApiItemToRow);
}, [filters, search, sortField, sortOrder, dispatch]);

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Manage Product Category" />

      <div className="d-flex justify-content-end align-items-center mb-3">

      </div>

      <DataTable
        config={{
          columns,
          data: data || [],
          fullData: allData,
          search,
          setSearch,
          filters: filterConfig,
          setFilters,
          sortField,
          sortOrder,
          handleSort,
          pageSize,
          setPageSize,
          currentPage,
          setCurrentPage,
          totalRecords,
          loading,
          //fetchFullData,
           fetchFullData: fetchFullDataWithFilters,
          filterableColumns: ["categorySubCategory"],
          addButton: {
            label: "Add Category",
            onClick: () => navigate("/admin/addProductCategory"),
          },
        }}
        export={{
          mapping: exportMapping,
          fileName: "Category_List",
        }}
      />
    </div>
  );
};

export default ManageCategory;
