import React, { useState, useEffect, useCallback } from "react";
import { Row, Col, Table, Button, Form, Pagination } from "react-bootstrap";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import SectionHeader from "../../../components/Shared/SectionHeader";
import api from "../../../services/api";
import { unwrapPageData } from "../../../utils/apiResponse";

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const mapMisRow = (row, idx) => ({
  id: row.demography_id || row.index || idx + 1,
  district: row.district || "-",
  block: row.block || "-",
  totalProductsUploaded: num(row.no_of_products ?? row.no_of_products_mapped),
  registeredBuyers: num(row.no_of_registered_buyers),
  totalOrdersReceived: num(row.product_purchase_request),
  totalOrderAmount: num(row.product_purchase_amount),
  ordersCompleted: num(row.product_purchase_completed),
  amount: num(row.product_purchase_completed_amount),
});

const MpMartMis1Report = () => {
  const [data, setData] = useState([]);
  const [allRows, setAllRows] = useState([]);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("district");
  const [sortOrder, setSortOrder] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);

  const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const iDisplayStart = (currentPage - 1) * pageSize;
      const params = {
        searchBoxVal: search || "",
        iDisplayStart,
        iDisplayLength: pageSize,
        iSortCol_0: 0,
        sSortDir_0: sortOrder,
        mDataProp_0: sortField,
      };

      const res = await api.get("/department/fetchMpMartMis1", { params });
      const page = unwrapPageData(res.data);
      const mapped = (page.content || []).map(mapMisRow);
      setData(mapped);
      setTotalRecords(page.totalElements || mapped.length);
    } catch (err) {
      console.error(err);
      setData([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  }, [search, sortField, sortOrder, currentPage, pageSize]);

  const fetchAllForExport = async () => {
    const params = {
      searchBoxVal: search || "",
      iDisplayStart: 0,
      iDisplayLength: Math.max(totalRecords, 100000),
      iSortCol_0: 0,
      sSortDir_0: sortOrder,
      mDataProp_0: sortField,
    };
    const res = await api.get("/department/fetchMpMartMis1", { params });
    const page = unwrapPageData(res.data);
    return (page.content || []).map(mapMisRow);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search, pageSize]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleExportExcel = async () => {
    const rows = await fetchAllForExport();
    setAllRows(rows);
    const worksheetData = rows.map((d, i) => ({
      "#": i + 1,
      District: d.district,
      Block: d.block,
      "Total Products Uploaded": d.totalProductsUploaded,
      "Registered Buyers on Portal": d.registeredBuyers,
      "Total Orders Received": d.totalOrdersReceived,
      "Total Order Amount (INR)": d.totalOrderAmount,
      "Orders Completed": d.ordersCompleted,
      "Amount (INR)": d.amount,
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "MpMart MIS Report");
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(
      blob,
      `MpMartMIS_Report_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const handleExportPDF = async () => {
    const rows = allRows.length ? allRows : await fetchAllForExport();
    const doc = new jsPDF("landscape");
    doc.setFontSize(16);
    doc.text("MpMart MIS Report", 14, 15);

    const tableColumn = [
      "#",
      "District",
      "Block",
      "Total Products Uploaded",
      "Registered Buyers on Portal",
      "Total Orders Received",
      "Total Order Amount (INR)",
      "Orders Completed",
      "Amount (INR)",
    ];

    const tableRows = rows.map((d, i) => [
      i + 1,
      d.district,
      d.block,
      d.totalProductsUploaded,
      d.registeredBuyers,
      d.totalOrdersReceived,
      d.totalOrderAmount,
      d.ordersCompleted,
      d.amount,
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 25,
      styles: { fontSize: 10, cellPadding: 3 },
      headStyles: { fillColor: [173, 216, 230] },
    });

    doc.save(`MpMartMIS_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const startEntry = totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endEntry = Math.min(currentPage * pageSize, totalRecords);

  const getPaginationItems = () => {
    const items = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = startPage + maxPagesToShow - 1;
    if (endPage > totalPages) {
      endPage = totalPages;
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    for (let number = startPage; number <= endPage; number++) {
      items.push(
        <Pagination.Item
          key={number}
          active={number === currentPage}
          onClick={() => setCurrentPage(number)}
        >
          {number}
        </Pagination.Item>
      );
    }
    return items;
  };

  const totals = data.reduce(
    (acc, row) => {
      acc.totalProductsUploaded += row.totalProductsUploaded || 0;
      acc.registeredBuyers += row.registeredBuyers || 0;
      acc.totalOrdersReceived += row.totalOrdersReceived || 0;
      acc.totalOrderAmount += row.totalOrderAmount || 0;
      acc.ordersCompleted += row.ordersCompleted || 0;
      acc.amount += row.amount || 0;
      return acc;
    },
    {
      totalProductsUploaded: 0,
      registeredBuyers: 0,
      totalOrdersReceived: 0,
      totalOrderAmount: 0,
      ordersCompleted: 0,
      amount: 0,
    }
  );

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="MpMart MIS Report" />

      <Row className="mb-4 align-items-center">
        <Col md={3}>
          <Form.Control
            type="text"
            placeholder="Search District or Block..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Col>

        <Col md="auto">
          <Button variant="outline-secondary" onClick={() => setSearch("")}>
            Clear
          </Button>
        </Col>

        <Col md="auto">
          <Form.Select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            {[5, 10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size} rows
              </option>
            ))}
          </Form.Select>
        </Col>

        <Col className="text-end">
          <button
            onClick={handleExportExcel}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              marginBottom: "1rem",
              marginRight: "1rem",
            }}
            title="Export to Excel"
          >
            <img
              src={`${IMAGE_URL}/images/excel.png`}
              alt="Export Excel"
              style={{ width: "50px", height: "50px" }}
            />
          </button>

          <button
            onClick={handleExportPDF}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              marginBottom: "1rem",
            }}
            title="Export to PDF"
          >
            <img
              src={`${IMAGE_URL}/images/pdf.png`}
              alt="Export PDF"
              style={{ width: "50px", height: "50px" }}
            />
          </button>
        </Col>
      </Row>

      <div className="table-container custom-table-container">
        <Table
          bordered
          hover
          responsive
          className="pink-table custom-pink-table align-middle text-center"
        >
          <thead>
            <tr>
              <th>#</th>
              <th onClick={() => handleSort("district")}>
                District{" "}
                {sortField === "district" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th onClick={() => handleSort("block")}>
                Block{" "}
                {sortField === "block" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th onClick={() => handleSort("totalProductsUploaded")}>
                Total Products Uploaded{" "}
                {sortField === "totalProductsUploaded" &&
                  (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th onClick={() => handleSort("registeredBuyers")}>
                Registered Buyers on Portal{" "}
                {sortField === "registeredBuyers" &&
                  (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th onClick={() => handleSort("totalOrdersReceived")}>
                Total Orders Received{" "}
                {sortField === "totalOrdersReceived" &&
                  (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th onClick={() => handleSort("totalOrderAmount")}>
                Total Order Amount (INR){" "}
                {sortField === "totalOrderAmount" &&
                  (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th onClick={() => handleSort("ordersCompleted")}>
                Orders Completed{" "}
                {sortField === "ordersCompleted" &&
                  (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th onClick={() => handleSort("amount")}>
                Amount (INR){" "}
                {sortField === "amount" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9}>Loading...</td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={9}>No records found</td>
              </tr>
            ) : (
              <>
                {data.map((row, idx) => (
                  <tr key={row.id || idx}>
                    <td>{startEntry + idx}</td>
                    <td>{row.district}</td>
                    <td>{row.block}</td>
                    <td>{row.totalProductsUploaded}</td>
                    <td>{row.registeredBuyers}</td>
                    <td>{row.totalOrdersReceived}</td>
                    <td>{row.totalOrderAmount}</td>
                    <td>{row.ordersCompleted}</td>
                    <td>{row.amount}</td>
                  </tr>
                ))}
                <tr className="fw-bold">
                  <td colSpan={3}>Page totals</td>
                  <td>{totals.totalProductsUploaded}</td>
                  <td>{totals.registeredBuyers}</td>
                  <td>{totals.totalOrdersReceived}</td>
                  <td>{totals.totalOrderAmount}</td>
                  <td>{totals.ordersCompleted}</td>
                  <td>{totals.amount}</td>
                </tr>
              </>
            )}
          </tbody>
        </Table>
      </div>

      <Row className="mt-3 align-items-center">
        <Col>
          Showing {startEntry} to {endEntry} of {totalRecords} entries
        </Col>
        <Col className="d-flex justify-content-end">
          <Pagination>
            <Pagination.Prev
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            />
            {getPaginationItems()}
            <Pagination.Next
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            />
          </Pagination>
        </Col>
      </Row>
    </div>
  );
};

export default MpMartMis1Report;
