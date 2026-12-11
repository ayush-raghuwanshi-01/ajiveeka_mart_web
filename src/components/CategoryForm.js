import React, { useEffect, useState } from "react";
import { Form, Button, Spinner } from "react-bootstrap";
import axios from "axios";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";

function CategoryForm({ initialData, onSaved }) {
  const [formData, setFormData] = useState({
    categoryName: "",
    parentCategoryId: "",
    displayOrder: 0,
    isActive: true,
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [parents, setParents] = useState([]);

  // 🔹 Load parent categories on mount
  useEffect(() => {
    fetchParentCategories();
  }, []);

  useEffect(() => {
    if (initialData) {
      setFormData({
        categoryName: initialData.categoryName || "",
        parentCategoryId: initialData.parentCategoryId || "",
        displayOrder: initialData.displayOrder || 0,
        isActive: initialData.isActive ?? true,
        description: initialData.description || "",
      });
    }
  }, [initialData]);

  const fetchParentCategories = async () => {
    try {
      const res = await axios.get("/api/categories");
      setParents(res.data.data || []);
    } catch (err) {
      console.error("Failed to load categories", err);
      toast.error("❌ Failed to load parent categories");
    }
  };

  // 🧮 Generate slug preview
  const slugPreview = formData.categoryName
    ? formData.categoryName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
    : "";

  // 🔹 Handle form input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  // 🔹 Save or update category
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.categoryName.trim()) {
      toast.warn("⚠️ Category name is required");
      return;
    }
   const confirmMessage = "Are you sure you want to submit?";
    const result = await Swal.fire({
      title: "Confirm",
      text: confirmMessage,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ff4081",
      cancelButtonColor: "#7f7e7e",
    });

    if (!result.isConfirmed) {
      return;
    }

    setLoading(true);
    try {
      if (initialData) {
        await axios.put(
          `/api/categories/${initialData.categoryId}`,
          formData,
        );
        toast.success("✅ Category updated successfully!");
      } else {
        await axios.post("/api/categories", formData);
        toast.success("✅ Category created successfully!");
      }
      onSaved?.();
      setFormData({
        categoryName: "",
        parentCategoryId: "",
        displayOrder: 0,
        isActive: true,
        description: "",
      });
    } catch (error) {
      console.error("Save failed:", error);
      const msg =
        error.response?.data?.message || "Something went wrong while saving!";
      toast.error(`❌ ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      categoryName: "",
      parentCategoryId: "",
      displayOrder: 0,
      isActive: true,
      description: "",
    });
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3">
        <Form.Label>Parent Category</Form.Label>
        <Form.Select
          name="parentCategoryId"
          value={formData.parentCategoryId}
          onChange={handleChange}
        >
          <option value="">-- None --</option>
          {parents.map((p) => (
            <option key={p.categoryId} value={p.categoryId}>
              {p.categoryName}
            </option>
          ))}
        </Form.Select>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Category Name</Form.Label>
        <Form.Control
          name="categoryName"
          value={formData.categoryName}
          onChange={handleChange}
          placeholder="Enter category name"
        />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Slug (auto-preview)</Form.Label>
        <Form.Control value={slugPreview} readOnly />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Display Order</Form.Label>
        <Form.Control
          type="number"
          name="displayOrder"
          value={formData.displayOrder}
          onChange={handleChange}
        />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Description</Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          name="description"
          value={formData.description}
          onChange={handleChange}
        />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Check
          type="checkbox"
          label="Active"
          name="isActive"
          checked={formData.isActive}
          onChange={handleChange}
        />
      </Form.Group>

      <div className="d-flex justify-content-end gap-2">
        <Button variant="secondary" onClick={handleReset} disabled={loading}>
          Reset
        </Button>

        <Button type="submit" variant="primary" disabled={loading}>
          {loading ? <Spinner animation="border" size="sm" /> : "Save"}
        </Button>
      </div>
    </Form>
  );
}

export default CategoryForm;
