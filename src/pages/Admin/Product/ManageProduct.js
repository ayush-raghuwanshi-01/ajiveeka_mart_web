import React, { useCallback, useMemo, useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";
import { Button } from "react-bootstrap";

import {
  fetchProducts,
  fetchAllProducts,
  selectManageProductState,
} from "../../../features/manageProduct/manageProductSlice";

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
  productName: item?.productName ?? "",
  status: item?.isEnabled ?? "",
  __raw: item,
});

const ManageProduct = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const productState = useSelector(selectManageProductState);

  const [refreshFlag, setRefreshFlag] = useState(0);
  const firstRun = useRef(true);




  
  /** Fetch paginated products */
  const fetchProductsApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const params = {
        search,
        sortField,
        sortOrder,
        page,
        pageSize,
      };

      const response = await dispatch(fetchProducts(params)).unwrap();

      return {
        data: (response.data || []).map(mapApiItemToRow),
        totalRecords: response.totalRecords ?? 0,
      };
    },
    [dispatch]
  );

  /** Fetch full export data */
  const fetchFullExportApi = useCallback(async () => {
    const params = {
      page: 1,
      pageSize: 1000000,
      search: "",
      sortField: "productName",
      sortOrder: "asc",
    };

    const response = await dispatch(fetchAllProducts(params)).unwrap();
    return (response || []).map(mapApiItemToRow);
  }, [dispatch]);

  /** Pagination hook */
  const {
    data,
    allData,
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
    fetchFullData,
  } = usePaginatedData(fetchProductsApi, "productName", fetchFullExportApi);

  /** Refresh effect */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    // trigger refetch
    setSearch((prev) => prev);
  }, [refreshFlag, setSearch]);

  /** Table columns */
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      { header: "Product Name", accessor: "productName", sortable: true },
      {
        header: "Status",
        accessor: "status",
        // render: (row) => (
        //   <span className={`badge ${row.status === "Active" ? "bg-success" : "bg-danger"}`}>
        //     {row.status}
        //   </span>
        // ),
      },
      {
        header: "Action",
        accessor: "action",
        render: (row) => (
          <button
            className="btn btn-pink btn-sm"
            onClick={() => navigate("/admin/addProduct", { state: { product: row.__raw } })}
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
      { label: "Product Name", key: "productName" },
      { label: "Status", key: "status" },
    ],
    []
  );

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Manage Products" />


<div className="d-flex justify-content-end align-items-center mb-3">
 
</div>


      <DataTable
        config={{
          columns,
          data,
          fullData: allData,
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
          fetchFullData,
          addButton: {
            label: "Add Product",
            onClick: () => navigate("/admin/addProduct"),
          },
        }}
        export={{
          mapping: exportMapping,
          fileName: "Products_List",
          fetchFullData,
        }}
      />
    </div>
  );
};

export default ManageProduct;
