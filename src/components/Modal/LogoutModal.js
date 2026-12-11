// src/components/common/LogoutModal.jsx
import React from "react";
import { Modal, Button } from "react-bootstrap";

export const LogoutModal = ({ show, onClose, onConfirm }) => {
  return (
    <Modal show={show} onHide={onClose} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold text-danger">Confirm Logout</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <p className="mb-0 fs-6 text-secondary">
          Are you sure you want to log out from your account?
        </p>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          Logout
        </Button>
      </Modal.Footer>
    </Modal>
  );
};


