import React, { useEffect, useState, useMemo } from "react";
import { Container, Card } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import api from "../../../services/api";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";

export default function ViewWarehousesPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  // search
  const [search, setSearch] = useState("");

  /* ---------------- FETCH DATA ---------------- */
  const fetchWarehouses = async () => {
    try {
      setLoading(true);

      const res = await api.get("/api/warehouses", {
        params: {
          page: currentPage - 1, // backend zero based
          size: pageSize,
        },
      });

      const { unwrapPageData } = await import("../../../utils/apiResponse");
      const data = unwrapPageData(res?.data);
      setRows(data.content);
      setTotalRecords(Number(data.totalElements || 0));
    } catch (e) {
      console.error("Failed to fetch warehouses", e);
      setRows([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, [currentPage, pageSize]);

  /* ---------------- CLIENT SEARCH FILTER ---------------- */
  const filteredData = useMemo(() => {
    if (!search) return rows;

    return rows.filter((r) =>
      `${r.name} ${r.address} ${r.pincode || ""} ${r.city || ""} ${r.contactPerson} ${r.contactMobile}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [rows, search]);

  /* ---------------- ADD SERIAL NUMBER ---------------- */
const tableData = useMemo(() => {
  return filteredData.map((row, index) => ({
    ...row,
    serial: (currentPage - 1) * pageSize + index + 1,
  }));
}, [filteredData, currentPage, pageSize]);

  /* ---------------- TABLE COLUMNS ---------------- */
  const columns = [
   {
    header: "S.No",
    accessor: "serial",
    cell: (_, index) =>
      (currentPage - 1) * pageSize + index + 1,
  },
    {
      header: "Warehouse Name",
      accessor: "name",
    },
    {
      header: "Address",
      accessor: "address",
    },
    {
      header: "Pincode",
      accessor: "pincode",
    },
    {
      header: "City",
      accessor: "city",
    },
    {
      header: "Contact Person",
      accessor: "contactPerson",
    },
    {
      header: "Mobile",
      accessor: "contactMobile",
    },
  ];

  /* ---------------- EXPORT CONFIG ---------------- */
  const exportConfig = {
    fileName: "Warehouses_List",
    mapping: [
      { label: "Warehouse Name", key: "name" },
      { label: "Address", key: "address" },
      { label: "Pincode", key: "pincode" },
      { label: "City", key: "city" },
      { label: "Contact Person", key: "contactPerson" },
      { label: "Mobile", key: "contactMobile" },
    ],
  };

  /* ---------------- FULL DATA FOR EXPORT ---------------- */
  const fetchFullData = async () => {
    const res = await api.get("/api/warehouses", {
      params: { page: 0, size: 10000 },
    });
    const { unwrapPageData } = await import("../../../utils/apiResponse");
    return unwrapPageData(res?.data).content;
  };

  return (
    <Container fluid className="p-4" style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}>
      <Card className="shadow-sm p-3">
        <h4 className="text-pink fw-bold mb-3">View Warehouses</h4>

        <DataTable
          config={{
            columns,
            // data: filteredData,
            data: tableData,
            search,
            setSearch,
            currentPage,
            setCurrentPage,
            pageSize,
            setPageSize,
            totalRecords,
            loading,
            fetchFullData,
            addButton: {
              label: "Add Warehouse",
              onClick: () => navigate("/admin/addWarehouse"),
            },
          }}
          export={exportConfig}
        />
      </Card>
    </Container>
  );
}