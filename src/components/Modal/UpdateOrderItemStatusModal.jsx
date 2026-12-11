import React, { useEffect, useState } from "react";
import { Modal, Button, Form } from "react-bootstrap";


const ORDER_ITEM_STATUSES = [
  { id: 1, label: "Pending" },
  { id: 2, label: "Confirmed" },
  { id: 3, label: "Processing" },
  { id: 4, label: "Shipped" },
  { id: 5, label: "In Transit" },
  { id: 6, label: "Delivered" },
  { id: 7, label: "Failed" },
  { id: 8, label: "Returned" },
  { id: 9, label: "Cancelled" },
];

const UpdateOrderItemStatusModal = ({ show, onHide, rowData, onSave }) => {
  const [statusId, setStatusId] = useState(null);

  useEffect(() => {
    if (rowData) {
      setStatusId(Number(rowData.__raw.item.itemStatus.statusId));
    }
  }, [rowData]);

  if (!rowData) return null;

  console.log("statusId :: ", statusId);

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>Update Order Item Status</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form>
          <Form.Group className="mb-2">
            <Form.Label>Order Item ID</Form.Label>
            <Form.Control value={rowData.orderItemId} disabled />
          </Form.Group>

          <Form.Group className="mb-2">
            <Form.Label>Order ID</Form.Label>
            <Form.Control value={rowData.orderId} disabled />
          </Form.Group>

          <Form.Group className="mb-2">
            <Form.Label>Product Name</Form.Label>
            <Form.Control value={rowData.productName} disabled />
          </Form.Group>

          {/* <Form.Group className="mb-2">
            <Form.Label>Unit Price</Form.Label>
            <Form.Control value={rowData.unitPrice} disabled />
          </Form.Group> */}

          <Form.Group className="mb-2">
            <Form.Label>Item Status</Form.Label>
            <Form.Select
              value={statusId ?? ""}
              onChange={(e) => setStatusId(Number(e.target.value))}
            >
              {/* <option key={statusId} value={statusId}
                onChange={(e) => setStatusId(Number(e.target.value))}
              >{ORDER_ITEM_STATUSES.find(s => s.id === statusId)?.label}
              </option> */}


              {statusId && (
                <option value={statusId}>
                  {ORDER_ITEM_STATUSES.find(s => s.id === statusId)?.label}
                </option>
              )}
              {
               
                  <option value={6}>
                    Delivered
                  </option>
               

              }


            </Form.Select>
          </Form.Group>
        </Form>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={() =>
            onSave({
              orderItemId: rowData.orderItemId,
              order: {
                orderId: rowData.orderId,
              },
              itemStatus: {
                statusId: statusId,
              }
            })
          }
          disabled={!statusId}
        >
          Update
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default UpdateOrderItemStatusModal;
