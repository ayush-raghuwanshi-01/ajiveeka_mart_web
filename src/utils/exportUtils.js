import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/* ----------------------------------------------------------
   UNIVERSAL EXCEL EXPORT (PROMISE-BASED)
-----------------------------------------------------------*/
export const exportToExcel = (data, filename) => {
  return new Promise((resolve) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, filename);

    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(blob, `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`);

    setTimeout(resolve, 400); // allows browser download to begin
  });
};

/* ----------------------------------------------------------
   UNIVERSAL PDF EXPORT (CHUNKED & PROMISE-BASED)
-----------------------------------------------------------*/
export const exportToPDF = (columns, rows, filename) => {
  return new Promise((resolve) => {
    if (!rows || rows.length === 0) return resolve();

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: "A4",
    });

    doc.setFontSize(12);
    doc.text(filename, 40, 30);

    const chunkSize = 500;
    let startY = 45;

    const processChunk = (start) => {
      const chunk = rows.slice(start, start + chunkSize);

     autoTable(doc, {
  head: [columns],
  body: chunk,
  startY: startY,

  styles: {
    fontSize: 9,
    cellPadding: 4,
    overflow: "linebreak",
  },

  headStyles: {
    fillColor: [63, 81, 181],
    textColor: [255, 255, 255],
    fontSize: 10,
    fontStyle: "bold",
    halign: "center",
    valign: "middle",
  },

  alternateRowStyles: {
    fillColor: [245, 247, 250],
  },

  tableWidth: "auto",
  margin: { left: 20, right: 20 },
});


      startY = doc.lastAutoTable.finalY + 20;

      if (start + chunkSize < rows.length) {
        setTimeout(() => processChunk(start + chunkSize), 50);
      } else {
        doc.save(`${filename}_${new Date().toISOString().slice(0, 10)}.pdf`);
        setTimeout(resolve, 500); // resolve after download starts
      }
    };

    processChunk(0);
  });
};
