import React, { useEffect, useState } from 'react';
import api from '../api/api';
import { Button, Table, Modal } from 'react-bootstrap';
import CategoryForm from '../components/CategoryForm';
import { toast } from 'react-toastify';

export default function CategoryList() {
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data);
    } catch (err) {
      toast.error('Failed to load categories');
    }
  };

  useEffect(() => { fetchCategories(); }, []);

  const handleEdit = (cat) => { setEditing(cat); setShowModal(true); };
  const handleCreate = () => { setEditing(null); setShowModal(true); };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      toast.success('Deleted');
      fetchCategories();
    } catch (err) { toast.error('Delete failed'); }
  };

  const onSaved = () => { setShowModal(false); fetchCategories(); };

  return (
    <div>
      <h3>Categories</h3>
      <Button onClick={handleCreate}>Create Category</Button>
      <Table striped bordered hover className="mt-3">
        <thead><tr><th>ID</th><th>Name</th><th>Parent</th><th>Order</th><th>Active</th><th>Actions</th></tr></thead>
        <tbody>
          {categories.map(c => (
            <tr key={c.categoryId}>
              <td>{c.categoryId}</td>
              <td>{c.categoryName}</td>
              <td>{c.parentCategoryId || '-'}</td>
              <td>{c.displayOrder}</td>
              <td>{c.isActive ? 'Yes' : 'No'}</td>
              <td>
                <Button size="sm" onClick={() => handleEdit(c)}>Edit</Button>{' '}
                <Button size="sm" variant="danger" onClick={() => handleDelete(c.categoryId)}>Delete</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton><Modal.Title>{editing ? 'Edit' : 'Create'} Category</Modal.Title></Modal.Header>
        <Modal.Body>
          <CategoryForm initialData={editing} onSaved={onSaved}/>
        </Modal.Body>
      </Modal>
    </div>
  );
}
