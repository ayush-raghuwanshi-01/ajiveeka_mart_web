import React, { useState } from "react";
import { Button, Modal, Table } from "react-bootstrap";

/**
 * Props:
 *  - data: array of objects to display in the table
 *  - columns: array of objects { key, label } to define table headers
 *  - buttonLabel: text for the button
 */
const ViewMoreButton = ({ data = [], columns = [], buttonLabel = "View more" }) => {
  const [show, setShow] = useState(false);

  return (
    <>
      <Button size="sm" variant="info" style={{ float: "right" }} onClick={() => setShow(true)}>
        {buttonLabel}
      </Button>

      <Modal show={show} onHide={() => setShow(false)} dialogClassName="modal-dialog-centered"
          style={{ marginTop: "80px" }}>
        <Modal.Header closeButton>
          <Modal.Title>{buttonLabel}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Table striped bordered hover>
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, idx) => (
                <tr key={idx}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.key === "sno" ? idx + 1 : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Table>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default ViewMoreButton;
