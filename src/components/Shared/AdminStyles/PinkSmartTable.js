import React, { useRef, useEffect, useState } from "react";
import { Table } from "react-bootstrap";
import "../../../css/pink-table.css";

const PinkSmartTable = ({
  columns,
  data,
  sortField,
  sortOrder,
  onSort,
  loading,
  error,
  onUpdate,
}) => {
  const wrapperRef = useRef(null);
  const [scrollNeeded, setScrollNeeded] = useState(false);

  useEffect(() => {
    if (wrapperRef.current) {
      const overflow =
        wrapperRef.current.scrollWidth > wrapperRef.current.clientWidth;
      setScrollNeeded(overflow);
    }
  }, [data]);

 
  return (
    <div
      ref={wrapperRef}
      style={{
        width: "100%",
        overflowX: scrollNeeded ? "auto" : "visible",
      }}
    >
      <Table
        bordered
        hover
        className="pink-table fixed-table align-middle text-center"
      >
        <thead>
          <tr>
            {columns.map((col, idx) => (
              <th
                key={idx}
                onClick={() => col.sortable && onSort(col.accessor)}
                style={{
                  cursor: col.sortable ? "pointer" : "default",
                  whiteSpace: "nowrap",
                }}
              >
                {col.header}
                {col.sortable && sortField === col.accessor && (
                  <span style={{ marginLeft: 5 }}>
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </th>
            ))}
          
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length + 1}>Loading...</td>
            </tr>
          ) : error ? (
            <tr>
              <td colSpan={columns.length + 1}>{error}</td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + 1}>No records found</td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {columns.map((col, colIndex) => (
                  <td key={colIndex} style={{ whiteSpace: "nowrap" }}>
                    {col.render ? col.render(row, rowIndex) : row[col.accessor]}
                  </td>
                ))}

                {/* ✅ ACTION COLUMN */}

                {/* {row.orderStatus === "confirmed" ? (
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => onUpdate && onUpdate(row)}
                    >
                      Update
                    </button>
                  </td>
                ) : (
                  <td style={{ whiteSpace: "nowrap" }}></td>
                )} */}
              </tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
};

export default PinkSmartTable;
