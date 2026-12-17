// pages/admin/ReceiptPrintView.jsx
import React, { useEffect, useRef, useState } from "react";
import { Button, Table } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import api from "../../../services/api";
import { useLocation, useNavigate, useParams } from "react-router-dom";

const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;
const API_URL = process.env.REACT_APP_API_URL;

export default function ReceiptPrintView() {
    const navigate = useNavigate();
    const location = useLocation();

    const backTo = location.state?.backTo || -1;
    const onBack = () => navigate(backTo);


    const { receiptNo } = useParams();
    const receiptRef = useRef();
    const [receipt, setReceipt] = useState([]);

    const fetchReceipt = async () => {
        try {
            const res = await api.get(`${API_URL}/api/receipt/getReceipt/${receiptNo}`);
            console.log("res ::", res);
            const body = res.data;
            const payload =
              body && typeof body === "object" && "status" in body
                ? body.data
                : body;
            setReceipt(Array.isArray(payload) ? payload : payload || []);
        } catch (e) {
            console.error("Receipt fetch failed", e);
        }
    };

    useEffect(() => {
        fetchReceipt();
    }, [receiptNo]);
const handlePrint = () => {
    window.print();
};

    // const handlePrint = () => {
    //     const printContents = receiptRef.current.innerHTML;
    //     const win = window.open("", "", "width=900,height=700");

    //     win.document.write(`
    //   <html>
    //     <head>
    //       <title>Goods Received Receipt</title>
    //       <style>
    //         @page { size: A4; margin: 15mm; }
    //         body { font-family: Arial; font-size: 12px; }
    //         table { width: 100%; border-collapse: collapse; }
    //         th, td { border: 1px solid #000; padding: 6px; }
    //         th { background: #f2f2f2; }
    //         .text-center { text-align: center; }
    //         .text-end { text-align: right; }
    //         img { height: 55px; }
    //       </style>
    //     </head>
    //     <body>${printContents}</body>
    //   </html>
    // `);

    //     win.document.close();
    //     win.focus();
    //     win.print();
    // };

    if (!receipt.length) return <p>Loading receipt...</p>;

    const header = receipt[0];

    return (
        <div className="container my-4">
            <Button variant="link" onClick={onBack}>
                <FaArrowLeft /> Back
            </Button>

         <div ref={receiptRef} className="p-4 border bg-white" style={{
            "display":"flex",justifyContent:"center"
         }}>
            <div className="receipt-page">

    {/* HEADER */}
    <div className="receipt-header">
        <img
            src={`${IMAGE_URL}/images/aajeevika_logo_blue.png`}
            alt="logo"
        />

        <div className="header-text">
            <h4>Madhya Pradesh State Rural Livelihoods Mission (MPSRLM)</h4>
            <div>Government of Madhya Pradesh</div>
            <h5 className="mart-title">Aajeevika Mart</h5>
            <div className="receipt-title">Goods Received Receipt</div>
        </div>
    </div>


    {/* RECEIPT INFO */}
    <table className="info-table">
        <tbody>
            <tr>
                <td><b>Receipt No.</b></td>
                <td>{header.receiptNo}</td>

                <td><b>Date Received</b></td>
                <td>{header.dateRecieved || "-"}</td>
            </tr>

            <tr>
                <td><b>SHG Code</b></td>
                <td>{header.shgCode}</td>

                <td><b>SHG Name</b></td>
                <td>{header.shgName}</td>
            </tr>

            <tr>

                <td><b>District</b></td>
                <td>{header.shgDistrict}</td>

                <td><b>Block</b></td>
                <td>{header.shgBlock}</td>
 
            </tr>

            <tr>
                <td><b>SHG Members</b></td>
                <td>
                    {header.shgMembersName?.join(", ")}
                </td>
                <td><b>GST NO.</b></td>
                <td colSpan={3}>
                    {header.gstNo}
                </td>
               
            </tr>
        </tbody>
    </table>


    {/* PURCHASE TITLE */}
    <div className="purchase-title">
        Purchase Details
    </div>


    {/* ITEMS */}
    <table className="items-table">
        <thead>
            <tr>
                <th>S.No.</th>
                <th>Product</th>
                <th>Category</th>
                <th>Sub Category</th>
                <th>Warehouse</th>
                <th>Unit</th>
                <th>Rate</th>
                <th>Qty</th>
                <th>Amount</th>
                <th>HSN</th>
                <th>SGST</th>
                <th>CGST</th>
            </tr>
        </thead>

        <tbody>
            {receipt.map((r, i) => (
                <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{r.productName}</td>
                    <td>{r.categoryName}</td>
                    <td>{r.subCategoryName}</td>
                    <td>{r.warehouseName}</td>
                    <td>{r.unit}</td>
                    <td>{r.itemRate}</td>
                    <td>{r.receiveQuantity}</td>
                    <td>{r.itemAmount}</td>
                    <td>{r.hsnCode}</td>
                    <td>{r.sgstPercent}</td>
                    <td>{r.cgstPercent}</td>
                </tr>
            ))}

            {/* TOTAL */}
            <tr className="total-row">
                <td colSpan="7">TOTAL</td>
                <td>
                    {receipt.reduce(
                        (sum, r) => sum + Number(r.receiveQuantity || 0),
                        0
                    )}
                </td>
                <td>
                    ₹
                    {receipt.reduce(
                        (sum, r) => sum + Number(r.itemAmount || 0),
                        0
                    )}
                </td>
                <td colSpan="3"></td>
            </tr>
        </tbody>
    </table>


    {/* FOOTER */}
    <div className="receipt-footer">

        <div className="system-text">
            This is a system generated receipt.
        </div>

        <div className="signature">
            Authorized Signature
        </div>

    </div>

</div>

</div>
            <div className="text-center mt-3">
                <Button variant="dark" onClick={handlePrint}>
                    🧾 Print / Download PDF
                </Button>
            </div>
        </div>
    );
}
