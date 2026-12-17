import React, { useEffect, useMemo, useState, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  Button,
  Form,
  Spinner,
  Container,
  Row,
  Col,
  InputGroup,
  Pagination,
  Modal,
} from "react-bootstrap";
import { httpGet } from "../../services/inventoryService";
import { getCategories } from "../../services/categoryService";
import { getDistricts } from "../../services/demographyService";
import { fetchSHGProductDetails } from "../../services/shgProductService";
import { AuthContext } from "../../context/AuthContext";
import DataTable from "../../components/Shared/AdminStyles/DataTable";
import api from "../../services/api";
const pinkTheme = {
  backgroundColor: "#ffe6f0",
  color: "#d63384",
  borderColor: "#f8c1d9",
};
const API_BASE = process.env.REACT_APP_API_URL;

// helpers
const safeStr = (v) => (v === null || v === undefined ? "" : String(v));

// relative "/images/..." ko full URL banane ke liye helper
const buildImageUrl = (u) => {
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  const base = API_BASE || "";
  return `${base}${u.startsWith("/") ? u : "/" + u}`;
};

export default function ViewInventory() {
  const navigate = useNavigate();
  const { demography } = useContext(AuthContext);

  // filters
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [search, setSearch] = useState("");

  // paging
  const [page, setPage] = useState(0);
  const size = 10;

  // data
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]); // from /api/inventory
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // masters
  const [catTree, setCatTree] = useState([]); // categories with childList
  const [catsLoading, setCatsLoading] = useState(true);

  const [warehouses, setWarehouses] = useState([]); // [{id,label,districtId,blockId}]
  const [whMap, setWhMap] = useState({}); // id -> warehouse object
  const [loadingWh, setLoadingWh] = useState(true);

  const [districts, setDistricts] = useState([]); // [{id,name}]
  const [districtMap, setDistrictMap] = useState({}); // id -> name

  // enrichment cache
  const [detailMap, setDetailMap] = useState({}); // invId -> inventory DTO (full)
  const shgMetaCache = useRef({}); // shgCode -> {groupName,mobileNo,districtName,blockName,...}

  // image modal
  const [showImgModal, setShowImgModal] = useState(false);
  const [modalImages, setModalImages] = useState([]); // array of urls



  // default demography from user
  const { districtId: defDistrictId, blockId: defBlockId } = useMemo(() => {
    const d = demography || {};
    return {
      districtId: d?.districtDemographyId || d?.districtId || "",
      blockId: d?.blockDemographyId || d?.blockId || "",
    };
  }, [demography]);
  const mapInventoryRow = (r, idx, page, size, detailMap, shgMetaCache) => {
    const det = detailMap[r.id] || {};
    const shgCode = safeStr(det.supplierId).trim();
    const shgMeta = shgMetaCache.current[shgCode] || {};

    let productName = r.productName;
    // if (shgMeta.sampleProductName) {
    //   productName = shgMeta.sampleProductName;
    // } else if (r.productMasterId) {
    //   productName = `#${r.productMasterId}`;
    // }
    /*if (shgMeta.sampleProductName) {
      productName = shgMeta.sampleProductName;
    }*/

    return {
      id: r.id,
      sno: page * size + idx + 1,
      productName,
      categoryId: r.categoryId,
      subCategoryId: r.subCategoryId,
      shgCode,
      shgName: shgMeta.groupName || "-",
      shgMobile: shgMeta.mobileNo || "-",
      district: shgMeta.districtName || "-",
      block: shgMeta.blockName || "-",
      warehouseId: r.warehouseId,
      warehouseName: r.warehouseName,
      quantityAvailable: r.quantityAvailable,
      warehouseName: r.warehouseName || det.warehouseName || "-", 
      minQuantity: r.minQuantity ?? det.minQuantity ?? "-",       
      maxQuantity: r.maxQuantity ?? det.maxQuantity ?? "-",
      msp: r.msp,
      discountPercent: r.discountPercent,
      salePrice: r.salePrice,
      __raw: r,
    };
  };
  const columns = useMemo(
    () => [
      { header: "S.No", accessor: "sno" },
      { header: "Product Name", accessor: "productName" },
      {
        header: "Category",
        accessor: "categoryId",
        render: (row) => categoryName(row.categoryId),
      },
      {
        header: "Sub Category",
        accessor: "subCategoryId",
        render: (row) =>
          subCategoryName(row.categoryId, row.subCategoryId),
      },
      { header: "SHG Code", accessor: "shgCode" },
      { header: "SHG Name", accessor: "shgName" },
      { header: "SHG Mobile", accessor: "shgMobile" },
      { header: "District", accessor: "district" },
      { header: "Block", accessor: "block" },
      {
        header: "Warehouse",
        accessor: "warehouseName",
        render: (row) =>
          warehouseLabel(row.warehouseId, row.warehouseName),
      },
      { header: "Qty", accessor: "quantityAvailable" },
      { header: "Min Qty", accessor: "minQuantity" },
      { header: "Max Qty", accessor: "maxQuantity" },
      // { header: "MSP", accessor: "msp" },
      { header: "Discount %", accessor: "discountPercent" },
      { header: "Sale Price(Payable)", accessor: "salePrice" },
      {
        header: "Action",
        accessor: "action",
        render: (row) => {
          const det = detailMap[row.id] || {};
          const hasImages =
            det.imageUrl1 ||
            det.imageUrl2 ||
            det.imageUrl3 ||
            det.imageUrl4 ||
            det.imageUrl5;

          return (
            <div className="d-flex gap-2">
              {hasImages ? (
                <Button
                  size="sm"
                  variant="outline-primary"
                  onClick={() => handleViewImages(row.id)}
                >
                  Images
                </Button>
              ) : (
                <span className="text-muted">No images</span>
              )}

              <Button
                size="sm"
                variant="outline-success"
                onClick={() =>
                  navigate("/admin/edit-inventory", {
                    state: {
                      pmsId: detailMap[row.id]?.productMappingId,
                    },
                  })
                }
              >
                Update
              </Button>
            </div>
          );
        },
      },
    ],
    [detailMap, page, size]
  );

  // load categories
  useEffect(() => {
    let alive = true;
    (async () => {
      setCatsLoading(true);
      try {
        const data = await getCategories(); // [{id,categoryName,childList:[{id,categoryName}]}]
        if (!alive) return;
        setCatTree(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("Error fetching categories:", e);
        if (!alive) return;
        setCatTree([]);
      } finally {
        if (alive) setCatsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // load districts (for name mapping)
  useEffect(() => {
    (async () => {
      try {
        const dist = await getDistricts();
        const list = Array.isArray(dist)
          ? dist
          : Array.isArray(dist?.aaData)
            ? dist.aaData
            : [];
        const norm = list.map((d) => ({
          id: d.demographyId || d.id || d.value || "",
          name: d.demographyName || d.name || d.label || "",
        }));
        setDistricts(norm);
        const dmap = {};
        norm.forEach((d) => {
          if (d.id) dmap[String(d.id)] = d.name;
        });
        setDistrictMap(dmap);
      } catch (e) {
        console.error("Error fetching districts:", e);
        setDistricts([]);
        setDistrictMap({});
      }
    })();
  }, []);

  // load warehouses (so we can show name, and derive district/block from it)
  useEffect(() => {
    let alive = true;
    (async () => {
      setLoadingWh(true);
      try {
        const res = await httpGet("/api/warehouses", {
          params: {
            districtId: defDistrictId || "",
            blockId: defBlockId || "",
            page: 0,
            size: 500,
          },
        });
        if (!alive) return;
        const { unwrapPageData } = await import("../../utils/apiResponse");
        const list = unwrapPageData(res).content;
        const mapped = list.map((w) => ({
          id: w.id ?? w.warehouseId ?? w.code,
          label: w.name
            ? `${w.name}${w.code ? ` (${w.code})` : ""}`
            : String(w.id ?? ""),
          districtId: w.districtDemographyId ?? null,
          blockId: w.blockDemographyId ?? null,
        }));
        setWarehouses(mapped);
        const map = {};
        mapped.forEach((w) => {
          map[String(w.id)] = w;
        });
        setWhMap(map);
      } catch (e) {
        console.error("Failed to load warehouses", e);
        setWarehouses([]);
        setWhMap({});
      } finally {
        if (alive) setLoadingWh(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [defDistrictId, defBlockId]);

  // fetch inventory list (IDs)
  const fetchList = async () => {
    setLoading(true);
    try {
      //const data = await httpGet("/api/inventory", {
      const response = await api.get("/api/inventory", {
        params: {
          districtId: defDistrictId || "",
          blockId: defBlockId || "",
          categoryId: categoryId || null,
          subCategoryId: subCategoryId || null,
          page,
          size,
        },
      });
      const { unwrapPageData } = await import("../../utils/apiResponse");
      const data = unwrapPageData(response.data);
      setRows(data.content);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (e) {
      console.error("Fetch view inventory failed", e);
      setRows([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  console.log("rows ::", rows);

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, categoryId, subCategoryId, defDistrictId, defBlockId]);

  // after rows change → enrich each item with /api/inventory/{id} (to get productMappingId, supplierId, images, etc.)
  useEffect(() => {
    if (!rows.length) {
      setDetailMap({});
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        //const promises = rows.map((r) => httpGet(`/api/inventory/${r.id}`));
        const promises = rows.map((r) => api.get(`/api/inventory/${r.id}`));
        const results = await Promise.allSettled(promises);
        const map = {};
        const shgFetches = [];

        results.forEach((pr, idx) => {
          if (pr.status !== "fulfilled" || !pr.value) return;
          const raw = pr.value.data;
          const d = raw?.status !== undefined && raw?.data != null ? raw.data : raw;
          if (!d) return;

          // PMS image fallback (already FULL URL)
          const pmsId = d.productMappingId;
          const pmsFallback = pmsId
            ? `${API_BASE}/mpmart/downloadImg/${pmsId}/1`
            : "";

          // Backend se "/images/..." aa raha hai -> full URL bana do
          const invWithImages = {
            ...d,
           /* imageUrl1: d.imageUrl1 ? buildImageUrl(d.imageUrl1) : pmsFallback,
            imageUrl2: buildImageUrl(d.imageUrl2),
            imageUrl3: buildImageUrl(d.imageUrl3),
            imageUrl4: buildImageUrl(d.imageUrl4),
            imageUrl5: buildImageUrl(d.imageUrl5),*/
            imageUrl1: d.imageUrl1 ? buildImageUrl(d.imageUrl1) : pmsFallback,
            imageUrl2: d.imageUrl2 ? buildImageUrl(d.imageUrl2) : "",
            imageUrl3: d.imageUrl3 ? buildImageUrl(d.imageUrl3) : "",
            imageUrl4: d.imageUrl4 ? buildImageUrl(d.imageUrl4) : "",
            imageUrl5: d.imageUrl5 ? buildImageUrl(d.imageUrl5) : "",
            warehouseName: d.wareHouseName || d.warehouseName || "", 
          };

          map[rows[idx].id] = invWithImages;

          // queue SHG meta fetch
          const shgCode = safeStr(d.supplierId).trim();
          if (shgCode && !shgMetaCache.current[shgCode]) {
            shgFetches.push(
              fetchSHGProductDetails({ shg: shgCode, page: 0, size: 1 })
                .then(({ list }) => {
                  const first =
                    Array.isArray(list) && list.length ? list[0] : null;
                  if (first) {
                    shgMetaCache.current[shgCode] = {
                      groupName: first.groupName || "",
                      mobileNo: first.mobileNo || "",
                      districtName: first.districtName || "",
                      blockName: first.blockName || "",
                      sampleProductName: first.productName || "",
                    };
                  } else {
                    shgMetaCache.current[shgCode] = {
                      groupName: "",
                      mobileNo: "",
                      districtName: "",
                      blockName: "",
                    };
                  }
                })
                .catch(() => {
                  shgMetaCache.current[shgCode] = {
                    groupName: "",
                    mobileNo: "",
                    districtName: "",
                    blockName: "",
                  };
                })
            );
          }
        });

        if (shgFetches.length) {
          await Promise.allSettled(shgFetches);
        }
        if (!cancelled) setDetailMap(map);
      } catch (e) {
        console.error("enrich inventory failed", e);
        if (!cancelled) setDetailMap({});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [rows]);

  // local search (on already fetched page)
  // const filteredRows = useMemo(() => {
  //   if (!search.trim()) return rows;
  //   const s = search.trim().toLowerCase();
  //   return rows.filter(
  //     (r) =>
  //       safeStr(r.warehouseName).toLowerCase().includes(s) ||
  //       safeStr(r.productMasterId).includes(s) ||
  //       safeStr(r.categoryId).includes(s) ||
  //       safeStr(r.subCategoryId).includes(s)

  //   );
  // }, [rows, search]);

  //   const tableData = useMemo(
  //   () =>
  //     filteredRows.map((r, idx) =>
  //       mapInventoryRow(r, idx, page, size, detailMap, shgMetaCache)
  //     ),
  //   [filteredRows, page, size, detailMap]
  // );

  const tableData = useMemo(
    () =>
      rows.map((r, idx) =>
        mapInventoryRow(r, idx, page, size, detailMap, shgMetaCache)
      ),
    [rows, page, size, detailMap]
  );

  // mappers for names
  const categoryName = (cid) => {
    if (!cid) return "-";
    const c = catTree.find((c) => String(c.id) === String(cid));
    return c?.categoryName || "-";
  };
  const subCategoryName = (cid, sid) => {
    if (!cid || !sid) return "-";
    const c = catTree.find((c) => String(c.id) === String(cid));
    const child = Array.isArray(c?.childList)
      ? c.childList.find((sc) => String(sc.id) === String(sid))
      : null;
    return child?.categoryName || "-";
  };
  const warehouseLabel = (wid, fallback) => {
    if (!wid) return fallback || "-";
    const w = whMap[String(wid)] || null;
    return w?.label || fallback || "-";
  };
  const districtNameByWarehouse = (wid) => {
    const w = whMap[String(wid)];
    if (!w || !w.districtId) return "";
    return districtMap[String(w.districtId)] || String(w.districtId);
  };

  const filteredRows = useMemo(() => {
    if (!search.trim()) return tableData;

    const s = search.trim().toLowerCase();

    return tableData.filter((r) => {
      const category = categoryName(r.categoryId).toLowerCase();
      const subCategory = subCategoryName(r.categoryId, r.subCategoryId).toLowerCase();

      return (
        safeStr(r.productName).toLowerCase().includes(s) ||
        safeStr(r.shgCode).toLowerCase().includes(s) ||
        safeStr(r.shgName).toLowerCase().includes(s) ||
        safeStr(r.district).toLowerCase().includes(s) ||
        safeStr(r.block).toLowerCase().includes(s) ||
        safeStr(r.shgMobile).toLowerCase().includes(s) ||
        category.includes(s) ||
        subCategory.includes(s)
      );
    });
  }, [tableData, search, catTree]);

  const currentPage = page + 1;

  // ---------- View Images handler ----------
  const handleViewImages = (invId) => {
    const det = detailMap[invId] || {};
    const urls = [
      det.imageUrl1,
      det.imageUrl2,
      det.imageUrl3,
      det.imageUrl4,
      det.imageUrl5,
    ].filter((u) => !!u);
    setModalImages(urls);
    setShowImgModal(true);
  };


  return (



    <Container
      fluid
      className="p-4"
      style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
    >
      <style>
        {`
  .inv-image-modal .modal-content {
    border-radius: 16px;
  }

  .inv-image-card {
    background: #fff;
    border-radius: 14px;
    padding: 10px;
    height: 230px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    transition: all 0.25s ease;
  }

  .inv-image-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
  }

  .inv-image {
    width: 100%;
    height: 170px;
    object-fit: cover;
    border-radius: 10px;
  }

  .inv-image-label {
    margin-top: 6px;
    font-size: 13px;
    font-weight: 500;
    color: #d63384;
    text-align: center;
  }

  .inv-image-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;   /* 👈 1 ya 2 image → center */
  gap: 20px;                 /* 👈 images ke beech spacing */
}



.inv-image-wrapper {
  flex: 0 0 200px;  /* fixed width card */
}

`}
      </style>

      <h3 className="mb-3" style={{ color: "#d63384", fontWeight: "bold" }}>
        View Inventory
      </h3>

      {/* Filters */}
      <Row className="mb-3 align-items-end">
        <Col md={3}>
          <Form.Label>Category</Form.Label>
          <Form.Select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(0);
            }}
            style={{ borderColor: "#d63384", color: "#d63384" }}
            disabled={catsLoading}
          >
            {[
              { id: "", name: "All Categories" },
              ...catTree.map((c) => ({
                id: c.id,
                name: c.categoryName,
              })),
            ].map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Label>Sub Category</Form.Label>
          <Form.Select
            value={subCategoryId}
            onChange={(e) => {
              setSubCategoryId(e.target.value);
              setPage(0);
            }}
            style={{ borderColor: "#d63384", color: "#d63384" }}
            disabled={catsLoading || !categoryId}
          >
            {(!categoryId
              ? [{ id: "", name: "All Subcategories" }]
              : [{ id: "", name: "All Subcategories" }].concat(
                (
                  catTree.find((c) => String(c.id) === String(categoryId))
                    ?.childList || []
                ).map((sc) => ({ id: sc.id, name: sc.categoryName }))
              )
            ).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Label>Search</Form.Label>
          <InputGroup>
            <Form.Control
              placeholder="Search warehouse/product/category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ borderColor: "#d63384" }}
            />
          </InputGroup>
        </Col>
        <Col md={3} className="mt-2">
          <Button
            variant="outline-danger"
            onClick={() => {
              setCategoryId("");
              setSubCategoryId("");
              setSearch("");
              setPage(0);
            }}
          >
            Clear Filters
          </Button>
        </Col>
      </Row>

      {/* Table */}
      <DataTable
        config={{
          columns,
          data: filteredRows,
          loading,
          search,
          setSearch,
          pageSize: size,
          currentPage: page + 1,
          totalRecords: totalElements,
          setCurrentPage: (p) => setPage(p - 1),
          disablePageSize: true, // since size is fixed = 10
          disableSearch :true,
        }}
      />


      {/* --------- IMAGE MODAL ---------- */}
      <Modal
        show={showImgModal}
        onHide={() => setShowImgModal(false)}
        size="lg"
        centered
        dialogClassName="inv-image-modal"

      >
        <Modal.Header closeButton>
          <Modal.Title>Product Images</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {modalImages.length ? (
            <div
              className={`inv-image-grid ${modalImages.length > 2 ? "multi" : ""
                }`}
            >
              {modalImages.map((url, i) => (
                <div key={i} className="inv-image-wrapper">
                  <div className="inv-image-card">
                    <img
                      src={url}
                      alt={`Image ${i + 1}`}
                      className="inv-image"
                      onError={(e) => {
                        e.currentTarget.src = "/no-image.png";
                      }}
                    />
                    <div className="inv-image-label">
                      Image {i + 1}
                    </div>
                  </div>
                </div>
              ))}
            </div>

          ) : (
            <div className="text-muted text-center py-4">
              No images available
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowImgModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
