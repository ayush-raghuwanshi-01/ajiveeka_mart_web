import React, { useEffect, useRef, useState } from "react";
import { Table, Button, Badge, Spinner } from "react-bootstrap";
import api from "../../services/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
const InvoiceView = ({ order, onBack }) => {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const invoiceRef = useRef();

  const API_URL = process.env.REACT_APP_API_URL;

const isIntraState =
  invoice?.shipToState
    ?.replace(/\s+/g, "")     // spaces hatao
    .toUpperCase() === "MADHYAPRADESH";


  useEffect(() => {
    const orderId = order?.orderId || order?.id;
    if (!orderId) return;

    api
      .get(`${API_URL}/api/invoice/${orderId}`)
      .then((res) => {
        setInvoice(res.data.data); // API DATA ONLY
        setLoading(false);
      })
      .catch((err) => {
        console.error("Invoice API error", err);
        setLoading(false);
      });
  }, [order]);


  if (loading)
    return (
      <div className="text-center p-4">
        <Spinner animation="border" />
      </div>
    );

  if (!invoice)
    return <p className="text-center">Invoice not available</p>;

  const handleDownloadPDF = () => {
  if (!invoice) return;

  const doc = new jsPDF("l", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();

  /* ================= HEADER ================= */


// Company Name (Bold & Dark)
doc.setFont("helvetica", "bold");
doc.setFontSize(18);
doc.setTextColor(0, 0, 0); // Pure black
doc.text("AajiveekaMart", 14, 15);

// Tax Invoice (Normal)
doc.setFont("helvetica", "normal");
doc.setFontSize(12);
doc.setTextColor(80, 80, 80); // Slight grey
doc.text("Tax Invoice", 14, 22);

// Right Side Info
doc.setFontSize(10);
doc.setTextColor(0, 0, 0);
doc.text(`Invoice No: ${invoice.invoiceNumber}`, pageWidth - 70, 15);
doc.text(`Order No: ${invoice.orderNumber}`, pageWidth - 70, 20);
doc.text(`Date: ${invoice.invoiceDate?.slice(0, 10)}`, pageWidth - 70, 25);

 

  const columns = [
    { header: "S.No", dataKey: "sno" },
    { header: "Product", dataKey: "product" },
    { header: "Qty", dataKey: "qty" },
    { header: "Unit Price", dataKey: "unit" },
    { header: "Gross Price", dataKey: "gross" },
    { header: "Discount Amt.", dataKey: "disc" },
    { header: "IGST %", dataKey: "igstp" },
    { header: "CGST %", dataKey: "cgstp" },
    { header: "SGST %", dataKey: "sgstp" },
    { header: "IGST Amt.", dataKey: "igst" },
    { header: "CGST Amt.", dataKey: "cgst" },
    { header: "SGST Amt.", dataKey: "sgst" },
    { header: "Total Amt.", dataKey: "total" },
    { header: "Status", dataKey: "status" },
  ];

  const rows = invoice.invoiceItems.map((item, index) => ({
    sno: index + 1,
    product: item.productName,
    qty: item.qty,
    unit: item.unitPrice.toFixed(2),
    gross: item.grossAmount.toFixed(2),
    disc: item.discountAmount.toFixed(2),
    igstp: isIntraState ? "0" : item.igstPercent,
    cgstp: isIntraState ? item.cgstPercent : "0",
    sgstp: isIntraState ? item.sgstPercent : "0",
    igst: isIntraState ? "0.00" : item.igstAmount.toFixed(2),
    cgst: isIntraState ? item.cgstAmount.toFixed(2) : "0.00",
    sgst: isIntraState ? item.sgstAmount.toFixed(2) : "0.00",
    total: item.totalAmount.toFixed(2),
    status: item.itemStatusName,
  }));

  autoTable(doc, {
    columns: columns,
    body: rows,
    startY: 70,
    styles: {
      fontSize: 9,
      cellPadding: 2,
      halign: "center", // 👈 All data center
      valign: "middle",
    },
    headStyles: {
      fillColor: [255, 64, 129],
      textColor: 255,
      halign: "center",
    },
    theme: "grid",
    horizontalPageBreak: true,
  });

  /* ================= BILL TO / SHIP TO (TABLE KE BAAD) ================= */

const billStartY = doc.lastAutoTable.finalY + 10;

doc.setDrawColor(180);
doc.rect(14, billStartY, pageWidth - 28, 35);

doc.setFontSize(11);
doc.text("Bill To", 18, billStartY + 7);
doc.text("Ship To", pageWidth / 2 + 5, billStartY + 7);

doc.setFontSize(9);

// Bill To
doc.text(invoice.billToName || "-", 18, billStartY + 13);
doc.text(invoice.billToAddress || "-", 18, billStartY + 18);
doc.text(
  `${invoice.billToCity || ""}, ${invoice.billToState || ""} - ${invoice.billToPin || ""}`,
  18,
  billStartY + 23
);
doc.text(`Phone: ${invoice.billToPhone || "-"}`, 18, billStartY + 28);

// Ship To
doc.text(invoice.shipToName || "-", pageWidth / 2 + 5, billStartY + 13);
doc.text(invoice.shipToAddress || "-", pageWidth / 2 + 5, billStartY + 18);
doc.text(
  `${invoice.shipToCity || ""}, ${invoice.shipToState || ""} - ${invoice.shipToPin || ""}`,
  pageWidth / 2 + 5,
  billStartY + 23
);
doc.text(`Phone: ${invoice.shipToPhone || "-"}`, pageWidth / 2 + 5, billStartY + 28);
  /* ================= TOTALS ================= */

const finalY = billStartY + 45;

  doc.setFontSize(10);
  doc.text(
    `Subtotal: ${invoice.subtotalAmount.toFixed(2)}`,
    pageWidth - 70,
    finalY
  );
  doc.text(
    `Total GST: ${invoice.taxAmount.toFixed(2)}`,
    pageWidth - 70,
    finalY + 6
  );
doc.text(
  `Discount: - ${invoice.discountAmount.toFixed(2)}`,
  pageWidth - 70,
  finalY + 12
);

/* ===== LINE BETWEEN DISCOUNT & GRAND TOTAL ===== */
doc.setDrawColor(0);
doc.setLineWidth(0.5);
doc.line(
  pageWidth - 70,
  finalY + 15,
  pageWidth - 10,
  finalY + 15
);

doc.setFont("helvetica", "bold");
doc.setFontSize(12);
doc.text(
  `Grand Total: ${invoice.totalAmount.toFixed(2)}`,
  pageWidth - 70,
  finalY + 22
);

  doc.setFontSize(9);
  doc.text(
    "This is a system generated invoice.",
    14,
    finalY + 30
  );

  doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
};
  const statusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "cancelled":
        return "danger";
      case "returned":
        return "warning";
      case "delivered":
        return "success";
      default:
        return "secondary";
    }
  };

  return (
    <div className="container my-4">
    <div>     <Button variant="link"   className="text-primary mb-3 p-0"onClick={onBack}>← Back</Button></div> 
 <div><Button    className="text-primary mb-3 p-0"
  
    onClick={handleDownloadPDF}
  >
    Download Invoice
  </Button></div>   
  
      <div
        ref={invoiceRef}
        style={{
          background: "#fff",
          padding: 24,
          borderRadius: 16,
          boxShadow: "0 10px 25px rgba(0,0,0,.1)"
        }}
      >
        {/* HEADER */}
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div>
            <h4 className="mb-0">AajiveekaMart</h4>
            <small>Tax Invoice</small>
          </div>

          <div style={{ textAlign: "right", fontSize: 14 }}>
            <div><b>Invoice No:</b> {invoice.invoiceNumber}</div>
               <div><b>Order No:</b> {invoice.orderNumber}</div>
            <div><b>Date:</b> {invoice.invoiceDate?.slice(0, 10)}</div>
         
          </div>
        </div>

        <hr />

        {/* ITEMS TABLE */}
        <Table bordered responsive size="sm">
          <thead style={{ background: "#f8f9fa", fontSize: 13 }}>
            <tr>
              <th>Sr. No.</th>
              <th>Product</th>
              <th>Qty.</th>
              <th>Unit Price</th>
              <th>Gross Price</th>
              <th>Discount Amount</th>

              <th>IGST %</th>
              <th>CGST %</th>
               <th>SGST %</th>

              <th>IGST ₹</th>
              <th>CGST ₹</th>
              <th>SGST ₹</th>

              <th>Total Amount₹</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {invoice.invoiceItems.map((item, idx) => (
              <tr key={item.invoiceItemId}>
                <td>{idx + 1}</td>
                <td>{item.productName}</td>
                <td>{item.qty}</td>
                <td>{item.unitPrice.toFixed(2)}</td>
                <td>{item.grossAmount.toFixed(2)}</td>
                <td>{item.discountAmount.toFixed(2)}</td>

                {/* <td>{item.igstPercent}%</td>
                <td>{item.cgstPercent}%</td>
                <td>{item.sgstPercent}%</td>

                <td>₹{item.igstAmount.toFixed(2)}</td>

                
                <td>₹{item.cgstAmount.toFixed(2)}</td>

                
                <td>₹{item.sgstAmount.toFixed(2)}</td> */}

                <td>{isIntraState ? "0" : `${item.igstPercent}`}</td>
<td>{isIntraState ? `${item.cgstPercent}` : "0"}</td>
<td>{isIntraState ? `${item.sgstPercent}` : "0"}</td>

<td>{isIntraState ? "0.00" : item.igstAmount.toFixed(2)}</td>
<td>{isIntraState ? item.cgstAmount.toFixed(2) : "0.00"}</td>
<td>{isIntraState ? item.sgstAmount.toFixed(2) : "0.00"}</td>


                <td><b>{item.totalAmount.toFixed(2)}</b></td>

                <td>
                  {/* <Badge bg={statusColor(item.itemStatusName)}> */}
                    {item.itemStatusName}
                  {/* </Badge> */}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
{/* BILL TO / SHIP TO */}
<div
  style={{
    display: "flex",
    border: "1px solid #ddd",
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 20,
    fontSize: 13
  }}
>
  {/* BILL TO */}
  <div style={{ flex: 1, padding: 12, borderRight: "1px solid #ddd" }}>
    <div
      style={{
        fontWeight: "bold",
        marginBottom: 6,
        color: "#333"
      }}
    >
      Bill To
    </div>

    <div><b>{invoice.billToName}</b></div>
    <div>{invoice.billToAddress}</div>
    <div>
      {invoice.billToCity}, {invoice.billToState || "-"} - {invoice.billToPin}
    </div>
    <div>Phone: {invoice.billToPhone}</div>
    <div>Pin Code: {invoice.billToPin || "-"}</div>
  </div>

  {/* SHIP TO */}
  <div style={{ flex: 1, padding: 12 }}>
    <div
      style={{
        fontWeight: "bold",
        marginBottom: 6,
        color: "#333"
      }}
    >
      Ship To
    </div>

    <div><b>{invoice.shipToName}</b></div>
    <div>{invoice.shipToAddress}</div>
    <div>
      {invoice.shipToCity}, {invoice.shipToState || "-"} - {invoice.shipToPin}
    </div>
    <div>Phone: {invoice.shipToPhone}</div>
    <div>Pin Code: {invoice.shipToPin || "-"}</div>
  </div>
</div>

        {/* TOTALS (DIRECT FROM API) */}
        <div style={{ width: 380, marginLeft: "auto", fontSize: 14 }}>
          <div className="d-flex justify-content-between">
            <span>Subtotal</span>
            <span>₹{invoice.subtotalAmount.toFixed(2)}</span>
          </div>

          <div className="d-flex justify-content-between">
            <span>Total GST</span>
            <span>₹{invoice.taxAmount.toFixed(2)}</span>
          </div>

          <div className="d-flex justify-content-between">
            <span>Discount</span>
            <span>- ₹{invoice.discountAmount.toFixed(2)}</span>
          </div>

          <hr />

          <div
            className="d-flex justify-content-between"
            style={{ fontWeight: "bold", fontSize: 16 }}
          >
            <span>Grand Total</span>
            <span>₹{invoice.totalAmount.toFixed(2)}</span>
          </div>
        </div>

        <div
          style={{
            textAlign: "center",
            marginTop: 20,
            fontSize: 12,
            color: "#777"
          }}
        >
          This is a system generated invoice. 
        </div>
      </div>
    </div>
  );
};

export default InvoiceView;
