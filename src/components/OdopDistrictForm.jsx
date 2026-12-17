import React, { useEffect, useMemo, useState } from "react";
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Card,
  Image
} from "react-bootstrap";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "bootstrap/dist/css/bootstrap.min.css";
import api from "../services/api";

const BASE_URL = process.env.REACT_APP_API_URL;

const CLUSTER_TYPE_OPTIONS = [
  { value: "FARM", label: "Farm" },
  { value: "NON_FARM", label: "Non-Farm" }
];

export default function OdopDistrictForm() {
  const [districts, setDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const emptyForm = {
    odopClusterDpiit: "",
    odopClusterMofpi: "",
    clusterTypeDpiit: "",
    clusterTypeMofpi: "",
    descriptionDpiit: "",
    descriptionMofpi: "",
    image1DpiitMultipart: null,
    image2DpiitMultipart: null,
    image3DpiitMultipart: null,
    image1MofpiMultipart: null,
    image2MofpiMultipart: null,
    image3MofpiMultipart: null
  };

  const [formData, setFormData] = useState(emptyForm);
  const [initialFormData, setInitialFormData] = useState(emptyForm);
  const [previewImages, setPreviewImages] = useState({});

  /* ================= FETCH DISTRICTS ================= */

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/mpmart/fetchOdopData");
        const { unwrapApiResponse } = await import("../utils/apiResponse");
        let list = [];
        try {
          const payload = unwrapApiResponse(res.data);
          list = Array.isArray(payload) ? payload : [];
        } catch {
          list = Array.isArray(res.data?.data)
            ? res.data.data
            : Array.isArray(res.data)
              ? res.data
              : [];
        }
        setDistricts(list);
      } catch {
        toast.error("Failed to load districts");
      }
    })();
  }, []);

  /* ================= LOAD DATA ================= */

  useEffect(() => {
    if (!selectedDistrict) return;

    const d = districts.find(x => String(x.id) === String(selectedDistrict));
    if (!d) return;

    const newForm = {
      odopClusterDpiit: d.odopClusterDpiit || "",
      odopClusterMofpi: d.odopClusterMofpi || "",
      clusterTypeDpiit: d.clusterTypeDpiit || "",
      clusterTypeMofpi: d.clusterTypeMofpi || "",
      descriptionDpiit: d.descriptionDpiit || "",
      descriptionMofpi: d.descriptionMofpi || "",
      image1DpiitMultipart: null,
      image2DpiitMultipart: null,
      image3DpiitMultipart: null,
      image1MofpiMultipart: null,
      image2MofpiMultipart: null,
      image3MofpiMultipart: null
    };

    setFormData(newForm);
    setInitialFormData(newForm);

    setPreviewImages({
      image1DpiitMultipart: d.image1Dpiit ? BASE_URL + d.image1Dpiit : null,
      image2DpiitMultipart: d.image2Dpiit ? BASE_URL + d.image2Dpiit : null,
      image3DpiitMultipart: d.image3Dpiit ? BASE_URL + d.image3Dpiit : null,
      image1MofpiMultipart: d.image1Mofpi ? BASE_URL + d.image1Mofpi : null,
      image2MofpiMultipart: d.image2Mofpi ? BASE_URL + d.image2Mofpi : null,
      image3MofpiMultipart: d.image3Mofpi ? BASE_URL + d.image3Mofpi : null
    });
  }, [selectedDistrict, districts]);

  /* ================= HANDLERS ================= */

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(p => ({ ...p, [name]: value }));
  };

  const handleFile = e => {
    const file = e.target.files[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) {
      toast.warning("Only PNG / JPG / JPEG allowed");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.warning("Image size must be less than 2MB");
      return;
    }

    setFormData(p => ({ ...p, [e.target.name]: file }));
    setPreviewImages(p => ({
      ...p,
      [e.target.name]: URL.createObjectURL(file)
    }));
  };

  /* ================= SAVE ================= */

  const handleSubmit = e => {
    e.preventDefault();
    setShowConfirm(true);
  };

  const confirmSave = async () => {
    setShowConfirm(false);
    setSaving(true);

    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => v && fd.append(k, v));

    try {
      // Must use api client so Bearer token is sent — /mpmart/updateOdopData/** is authenticated.
      const res = await api.post(`/mpmart/updateOdopData/${selectedDistrict}`, fd);
      const { normalizeMutationResponse } = await import("../utils/apiResponse");
      const result = normalizeMutationResponse(res.data);
      if (!result.ok) {
        throw new Error(result.message || "Error while saving data");
      }
      toast.success(result.message || "ODOP data saved successfully");
      setInitialFormData(formData);
    } catch (err) {
      toast.error(err?.message || "Error while saving data");
    } finally {
      setSaving(false);
    }
  };

  const isSaveDisabled = useMemo(
    () => JSON.stringify(formData) === JSON.stringify(initialFormData),
    [formData, initialFormData]
  );

  /* ================= IMAGE ROW (FIXED SIZE) ================= */

  const ImageRow = ({ names }) => (
    <Row className="g-3">
      {names.map((n, i) => (
        <Col xs={4} key={n} className="text-center">
          <Form.Label>Image {i + 1}</Form.Label>

          <div
            style={{
              height: "120px",
              width: "100%",
              border: "1px dashed #ccc",
              borderRadius: 4,
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 6
            }}
          >
            {previewImages[n] ? (
              <Image
                src={previewImages[n]}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover"
                }}
              />
            ) : (
              <span className="text-muted small">No Image</span>
            )}
          </div>

          <Form.Control
            type="file"
            name={n}
            accept=".jpg,.jpeg,.png"
            onChange={handleFile}
            size="sm"
          />
        </Col>
      ))}
    </Row>
  );

  return (
    <>
      

      <Container className="py-4">
        <Card className="p-4">
          <h4 className="text-center mb-4">District ODOP Management</h4>

        
<Card
  className="mb-4 shadow-sm"
  style={{
    borderRadius: "12px",
    background: "linear-gradient(135deg, #f8f9fa, #eef2f7)"
  }}
>
  <Card.Body>
    <Row className="align-items-center">
      <Col md={4}>
        <h6 className="mb-1 fw-bold text-primary">
          📍 Select District
        </h6>
        <small className="text-muted">
          Choose district to manage ODOP details
        </small>
      </Col>

      <Col md={8}>
        <Form.Select
          value={selectedDistrict}
          onChange={e => setSelectedDistrict(e.target.value)}
          style={{
            maxWidth: "420px",
            borderRadius: "8px"
          }}
        >
          <option value="">-- Select District --</option>
          {districts.map(d => (
            <option key={d.id} value={d.id}>
              {d.demographyNameEng}
            </option>
          ))}
        </Form.Select>
      </Col>
    </Row>
  </Card.Body>
</Card>


          {selectedDistrict && (
            <Form onSubmit={handleSubmit}>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-2">
                    <Form.Label>Product 1 </Form.Label>
                    <Form.Control
                      name="odopClusterDpiit"
                      value={formData.odopClusterDpiit}
                      onChange={handleChange}
                    />
                  </Form.Group>
                <br />
                  <Form.Group className="mb-2">
                    <Form.Label>Cluster Type - DPIIT</Form.Label>
                    <Form.Select
                      name="clusterTypeDpiit"
                      value={formData.clusterTypeDpiit}
                      onChange={handleChange}
                    >
                      <option value="">-- Select Type --</option>
                      {CLUSTER_TYPE_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
 <br />
                  <Form.Group className="mb-3">
                    <Form.Label>Description - DPIIT</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      name="descriptionDpiit"
                      value={formData.descriptionDpiit}
                      onChange={handleChange}
                    />
                  </Form.Group>
 <br />
                  <Card className="mb-4 p-3">
                    <h6>DPIIT Images</h6>
                    <ImageRow
                      names={[
                        "image1DpiitMultipart",
                        "image2DpiitMultipart",
                        "image3DpiitMultipart"
                      ]}
                    />
                  </Card>
                </Col>

                <Col md={6}>
                  <Form.Group className="mb-2">
                    <Form.Label>Product 2 </Form.Label>
                    <Form.Control
                      name="odopClusterMofpi"
                      value={formData.odopClusterMofpi}
                      onChange={handleChange}
                    />
                  </Form.Group>
 <br />
                  <Form.Group className="mb-2">
                    <Form.Label>Cluster Type - MOFPI</Form.Label>
                    <Form.Select
                      name="clusterTypeMofpi"
                      value={formData.clusterTypeMofpi}
                      onChange={handleChange}
                    >
                      <option value="">-- Select Type --</option>
                      {CLUSTER_TYPE_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
 <br />
                  <Form.Group className="mb-3">
                    <Form.Label>Description - MOFPI</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      name="descriptionMofpi"
                      value={formData.descriptionMofpi}
                      onChange={handleChange}
                    />
                  </Form.Group>
 <br />
                  <Card className="mb-4 p-3">
                    <h6>MOFPI Images</h6>
                    <ImageRow
                      names={[
                        "image1MofpiMultipart",
                        "image2MofpiMultipart",
                        "image3MofpiMultipart"
                      ]}
                    />
                  </Card>
                </Col>
              </Row>

              <Button
                className="w-100 mt-4"
                type="submit"
                disabled={saving || isSaveDisabled}
              >
                {saving ? "Saving..." : "Save ODOP Details"}
              </Button>

              {showConfirm && (
                <div className="text-center mt-3 p-2 border rounded bg-light">
                  <b>Are you sure want to save?</b>
                  <div className="mt-2 d-flex justify-content-center gap-3">
                    <Button size="sm" variant="success" onClick={confirmSave}>
                      Yes
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setShowConfirm(false)}
                    >
                      No
                    </Button>
                  </div>
                </div>
              )}
            </Form>
          )}
        </Card>
      </Container>
    </>
  );
}
