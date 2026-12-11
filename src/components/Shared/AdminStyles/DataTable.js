
import React, { useMemo, useState, useEffect } from "react";
import { Row, Col, Form, Pagination, Button, Modal } from "react-bootstrap";
import PinkSmartTable from "./PinkSmartTable";
import ExportButton from "./ExportButton";
import { exportToExcel, exportToPDF } from "../../../utils/exportUtils";

const DataTable = ({ config, export: exportConfig }) => {
  const {
    columns,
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
    fetchFullData,
    addButton,
    filterableColumns,
    filters: filterConfig,
    onUpdate, 
    disablePageSize,
  } = config;

  const [localSearch, setLocalSearch] = useState(search || "");
  const [exportLoading, setExportLoading] = useState("");

  useEffect(() => {
    setLocalSearch(search || "");
  }, [search]);

  const mapping = exportConfig?.mapping || [];
  const fileName = exportConfig?.fileName || "Export_List";
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "";

  // const filterCols = useMemo(
  //   () =>
  //     Array.isArray(filterableColumns) && filterableColumns.length > 0
  //       ? columns.filter((col) => filterableColumns.includes(col.accessor))
  //       : [],
  //   [filterableColumns, columns]
  // );

  const filterCols = useMemo(() => {
  if (!filterConfig || !filterableColumns) return [];

  return filterableColumns.map((key) => ({
    accessor: key,
    header: filterConfig[key]?.label || key,
  }));
}, [filterableColumns, filterConfig]);


  const paginationItems = useMemo(() => {
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(currentPage - 2, 1);
    let end = Math.min(start + maxButtons - 1, totalPages);
    if (end - start < maxButtons - 1) start = Math.max(end - maxButtons + 1, 1);

    pages.push(
      <Pagination.First key="first" disabled={currentPage === 1} onClick={() => setCurrentPage(1)} />,
      <Pagination.Prev key="prev" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} />
    );

    for (let i = start; i <= end; i++) {
      pages.push(
        <Pagination.Item key={i} active={i === currentPage} onClick={() => setCurrentPage(i)}>
          {i}
        </Pagination.Item>
      );
    }

    pages.push(
      <Pagination.Next key="next" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} />,
      <Pagination.Last key="last" disabled={currentPage === totalPages} onClick={() => setCurrentPage(totalPages)} />
    );

    return pages;
  }, [currentPage, totalPages, setCurrentPage]);

  const handleSearchClick = () => {
    setSearch(localSearch);
    setCurrentPage(1);
  };

  /* ---------------- EXPORT EXCEL ---------------- */
  const handleExcel = async () => {
    setExportLoading("excel");
    try {
      const allRows = await fetchFullData();
      const formatted = allRows.map((row, i) => {
        const obj = { "S.No": i + 1 };
        mapping.forEach((m) => (obj[m.label] = row[m.key]));
        return obj;
      });
      await exportToExcel(formatted, fileName);
    } finally {
      setExportLoading("");
    }
  };

  /* ---------------- EXPORT PDF ---------------- */
  const handlePDF = async () => {
    setExportLoading("pdf");
    try {
      const allRows = await fetchFullData();
      const rows = allRows.map((row, i) => [i + 1, ...mapping.map((m) => row[m.key])]);
      const headers = ["S.No", ...mapping.map((m) => m.label)];
      await exportToPDF(headers, rows, fileName);
    } finally {
      setExportLoading("");
    }
  };

  return (
    <>
      {/* SEARCH + ACTION ROW */}
      {!config.disableSearch && (
      <Row className="mb-2 align-items-center">
        <Col md={4}>
          <Form.Control
            placeholder="Search..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
          />
        </Col>

        <Col md="auto">
          <Button className="btn-pink ms-2" onClick={handleSearchClick}>
            Search
          </Button>
        </Col>

        <Col md="auto">
          <Button
            className="btn-pink ms-2"
            onClick={() => {
              setSearch("");
              setLocalSearch("");
              if (filterConfig) {
                Object.values(filterConfig).forEach((f) => f.onChange && f.onChange(""));
              }
              setCurrentPage(1);
            }}
          >
            Clear
          </Button>
        </Col>

        {/* <Col md="auto">
          <Form.Select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="ms-2"
            style={{ width: "auto" }}
          >
            {[5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n} rows
              </option>
            ))}
          </Form.Select>
        </Col> */}
      </Row>
      )}

     {/* INLINE FILTERS */}
{filterCols.length > 0 && filterConfig && (
  <Row className="mb-3">
    {filterCols.map((col) => {
      const cfg = filterConfig[col.accessor];
      if (!cfg) return null;

      return (
        <Col md={3} key={col.accessor}>
          <Form.Group>
            <Form.Label className="fw-semibold">
              {cfg.label || col.header}
            </Form.Label>

            {cfg.type === "dropdown" ? (
              <Form.Select
                value={cfg.value || ""}
                onChange={(e) => {
                  cfg.onChange && cfg.onChange(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="">All</option>
                {(cfg.options || []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Form.Select>
            ) : (
              <Form.Control
                value={cfg.value || ""}
                onChange={(e) => {
                  cfg.onChange && cfg.onChange(e.target.value);
                  setCurrentPage(1);
                }}
              />
            )}
          </Form.Group>
        </Col>
      );
    })}
  </Row>
)}

      {/* EXPORT + ADD */}
      {/* EXPORT + PAGE SIZE + ADD BUTTON ROW */}
<Row className="mb-3 align-items-center">
  {!disablePageSize && (
  <Col md="auto">
    <Form.Select
      value={pageSize}
      onChange={(e) => {
        setPageSize(Number(e.target.value));
        setCurrentPage(1);
      }}
      style={{ width: "auto" }}
    >
      {[5, 10, 20, 50].map((n) => (
        <option key={n} value={n}>
          {n} rows
        </option>
      ))}
    </Form.Select>
  </Col>
)}


  <Col className="text-end">
    {mapping.length > 0 && (
      <>
        <ExportButton
          title="Export Excel"
          onClick={handleExcel}
          iconUrl={`${IMAGE_BASE_URL}/images/excel.png`}
          disabled={exportLoading !== ""}
        />
        <ExportButton
          title="Export PDF"
          onClick={handlePDF}
          iconUrl={`${IMAGE_BASE_URL}/images/pdf.png`}
          disabled={exportLoading !== ""}
        />
      </>
    )}

    {addButton && (
      <Button className="btn-pink ms-2" onClick={addButton.onClick}>
        {addButton.label}
      </Button>
    )}
  </Col>
</Row>

      {/* TABLE */}
      <PinkSmartTable
        columns={columns}
        data={data}
        loading={loading}
        sortField={sortField}
        sortOrder={sortOrder}
        onSort={handleSort}
        onUpdate={onUpdate}
      />

      {/* PAGINATION */}
      <Row className="mt-3 align-items-center">
        <Col>
          Showing {totalRecords ? (currentPage - 1) * pageSize + 1 : 0} to{" "}
          {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords} records
        </Col>
        <Col className="text-end">
          {totalPages > 1 && <Pagination>{paginationItems}</Pagination>}
        </Col>
      </Row>

      {/* PROCESSING MODAL */}
      <Modal show={exportLoading !== ""} centered backdrop="static" keyboard={false}>
        <Modal.Body className="text-center py-4">
          <div className="spinner-border text-pink mb-3"></div>
          <div className="fw-bold">
            {exportLoading === "excel" && "Preparing Excel... Downloading..."}
            {exportLoading === "pdf" && "Preparing PDF... Downloading..."}
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default DataTable;
