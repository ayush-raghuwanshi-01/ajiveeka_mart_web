import React, { useState, useEffect, useCallback } from "react";
import { Row, Col, Table, Button, Form, Pagination } from "react-bootstrap";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import SectionHeader from "../../../components/Shared/SectionHeader";

const MpMartMis1Report = () => {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("district");
  const [sortOrder, setSortOrder] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);

  const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;

  // Dummy data for demo
  const dummyData = [
    {
      id: 1,
      district: "District A",
      block: "Block 1",
      totalProductsUploaded: 100,
      registeredBuyers: 20,
      totalOrdersReceived: 50,
      totalOrderAmount: 5000,
      ordersCompleted: 45,
      amount: 4500,
    },
    {
      id: 2,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 3,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 4,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 5,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 6,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 7,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 8,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 9,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    },
    {
      id: 10,
      district: "District B",
      block: "Block 2",
      totalProductsUploaded: 80,
      registeredBuyers: 15,
      totalOrdersReceived: 30,
      totalOrderAmount: 3000,
      ordersCompleted: 28,
      amount: 2800,
    }
    // add more rows as needed
  ];

  // Fetch data function
  const fetchData = useCallback(() => {
    setLoading(true);
    try {
      let filtered = dummyData.filter(
        (d) =>
          d.district.toLowerCase().includes(search.toLowerCase()) ||
          d.block.toLowerCase().includes(search.toLowerCase())
      );

      filtered.sort((a, b) => {
        const valA = (a[sortField] || "").toString().toLowerCase();
        const valB = (b[sortField] || "").toString().toLowerCase();
        if (valA < valB) return sortOrder === "asc" ? -1 : 1;
        if (valA > valB) return sortOrder === "asc" ? 1 : -1;
        return 0;
      });

      setTotalRecords(filtered.length);
      const start = (currentPage - 1) * pageSize;
      setData(filtered.slice(start, start + pageSize));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, sortField, sortOrder, currentPage, pageSize]);

  // Reset to first page when search or pageSize changes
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

  const handleExportExcel = () => {
    const worksheetData = dummyData.map((d, i) => ({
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

  const handleExportPDF = () => {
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

    const tableRows = dummyData.map((d, i) => [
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

  // Pagination items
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

  // Calculate totals for numeric columns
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
                <td colSpan="9">Loading...</td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan="9">No records found</td>
              </tr>
            ) : (
              <>
                {data.map((d, index) => (
                  <tr key={d.id}>
                    <td>{(currentPage - 1) * pageSize + index + 1}</td>
                    <td>{d.district}</td>
                    <td>{d.block}</td>
                    <td>{d.totalProductsUploaded}</td>
                    <td>{d.registeredBuyers}</td>
                    <td>{d.totalOrdersReceived}</td>
                    <td>{d.totalOrderAmount}</td>
                    <td>{d.ordersCompleted}</td>
                    <td>{d.amount}</td>
                  </tr>
                ))}
                <tr style={{ fontWeight: "bold", backgroundColor: "#f2f2f2" }}>
                  <td>Total</td>
                  <td>0.0</td>
                  <td>0.0</td>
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

      <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap">
        <div className="text-muted small mb-2 mb-md-0">
          Showing <strong>{startEntry}</strong> to <strong>{endEntry}</strong> of{" "}
          <strong>{totalRecords}</strong> entries
        </div>

        {totalPages > 1 && (
          <Pagination className="mb-0 flex-wrap">
            <Pagination.First
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(1)}
            />
            <Pagination.Prev
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            />
            {getPaginationItems()}
            <Pagination.Next
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            />
            <Pagination.Last
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(totalPages)}
            />
          </Pagination>
        )}
      </div>
    </div>
  );
};

export default MpMartMis1Report;
