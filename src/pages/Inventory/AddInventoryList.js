import React, { useEffect, useMemo, useState, useContext } from "react";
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
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { getCategories } from "../../services/categoryService";
import { getDistricts } from "../../services/demographyService";
import { fetchSHGProductDetails } from "../../services/shgProductService";
import api from "../../services/api";
import DataTable from "../../components/Shared/AdminStyles/DataTable";
const pinkTheme = {
  backgroundColor: "#ffe6f0",
  color: "#d63384",
  borderColor: "#f8c1d9",
};

function AddInventoryList() {
  const navigate = useNavigate();
  const { demography } = useContext(AuthContext);
  // pmsId -> true/false
  const [pmsExistMap, setPmsExistMap] = useState({});

  // ---------------- FILTERS ----------------
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [search, setSearch] = useState("");

  // ---------------- PAGINATION ----------------
  const [page, setPage] = useState(0);

  const [size, setSize] = useState(10);
  // ---------------- DATA ----------------
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // ---------------- MASTERS ----------------
  const [categories, setCategories] = useState([]);
  const [subcats, setSubcats] = useState([]);

  // dynamic district list (as per new API)
  const [dynamicDistricts, setDynamicDistricts] = useState([]);
  const [isDistrictLoading, setIsDistrictLoading] = useState(true);

  const currentPage = page + 1;

  const PAGE_WINDOW = 30;
  const mapInventoryToRow = (item) => ({
  id: item.pmsId || item.id,

  productName: item.productName,
  productNameHindi: item.productNameHindi,

  // Category details
  categoryId: item.categoryId,
  categoryName: item.categoryName,
  categoryNameHindi: item.categoryNameHindi,

  subCategoryId: item.subCategoryId,
  subCategoryName: item.subCategoryName,

  shgGroupCode: item.shgGroupCode,
  groupName: item.groupName,
  mobileNo: item.mobileNo,

  districtName: item.districtName,
  blockName: item.blockName,

  priceMRP: item.priceMRP,
  priceMSP: item.priceMSP,

  imageUrl:
    item.image1 ||
    item.image2 ||
    item.image3 ||
    "",

  pmsId: item.pmsId,
});

  const startPage =
    Math.floor((currentPage - 1) / PAGE_WINDOW) * PAGE_WINDOW + 1;

  const endPage = Math.min(startPage + PAGE_WINDOW - 1, totalPages);

  // user default demography
  const defaultDemo = useMemo(() => {
    const d = demography || {};
    return {
      districtId: d?.districtDemographyId || d?.districtId || "",
      blockId: d?.blockDemographyId || d?.blockId || "",
    };
  }, [demography]);
  const columns = useMemo(
    () => [
      {
        header: "S.No.",
        render: (_, idx) => (currentPage - 1) * size + idx + 1,
      },
      {
        header: "Image",
        render: (row) =>
          row.imageUrl ? (
            <img
              src={row.imageUrl}
              alt={row.productName || "Product"}
              style={{ width: 70, height: 70, objectFit: "cover", borderRadius: 6 }}
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          ) : (
            <span className="text-muted">No image</span>
          ),
      },
      {
        header: "Product Name",
        accessor: "productName",
        render: (row) => (
          <>
            <div className="fw-semibold">{row.productName || "-"}</div>
            {row.productNameHindi && (
              <div className="text-muted small">{row.productNameHindi}</div>
            )}
          </>
        ),
      },
      {
  header: "Category",
  render: (row) => row.categoryName || "-",
},
{
  header: "Sub Category",
  render: (row) => row.subCategoryName || "-",
},
      { header: "SHG Code", accessor: "shgGroupCode" },
      { header: "SHG Name", accessor: "groupName" },
      { header: "SHG Mobile", accessor: "mobileNo" },
      { header: "District", accessor: "districtName" },
      { header: "Block", accessor: "blockName" },
      { header: "Actual Price", accessor: "priceMRP" },
      // { header: "MSP", accessor: "priceMSP" },
      {
  header: "Action",

  render: (row) =>
    pmsExistMap[row.pmsId] ? (

      <Button size="sm" variant="secondary" disabled>
        Added
      </Button>

    ) : (

      <Button
        size="sm"
        style={{
          backgroundColor: "#ff66a3",
          border: "none",
        }}
        disabled={!row.pmsId}
        onClick={() =>
          navigate(`/admin/addinventoryform/${row.pmsId}`)
        }
      >
        Add
      </Button>

    ),
},
    ],
   [page, size, pmsExistMap, navigate]
  );


  // --------------- LOAD CATEGORY + DISTRICT (OLD) ---------------
  useEffect(() => {
    (async () => {
      try {
        const cats = await getCategories();
        setCategories(Array.isArray(cats) ? cats : []);

        // agar tum purana getDistricts bhi use kar rahe ho to ye rehne do (optional)
        await getDistricts();

        if (defaultDemo.districtId) {
          setDistrictId(String(defaultDemo.districtId));
        }
      } catch (e) {
        console.error("Masters load failed", e);
      }
    })();
  }, [defaultDemo.districtId]);

  // --------------- CATEGORY → SUBCATEGORY ---------------
  useEffect(() => {
    if (!categoryId) {
      setSubcats([]);
      setSubCategoryId("");
      return;
    }
    const cat = categories.find((c) => String(c.id) === String(categoryId));
    const children = Array.isArray(cat?.childList) ? cat.childList : [];
    setSubcats(
      children.map((s) => ({ id: String(s.id), name: s.categoryName }))
    );
    setSubCategoryId("");
  }, [categoryId, categories]);

  // --------------- CATEGORY CSV BUILDER ---------------
  /**
   * UI se:
   *  - agar subCategory select hai → sirf uska id
   *  - agar sirf parent category select hai → uske saare children ids
   */
  const buildCategoryCsv = () => {
    if (subCategoryId) return String(subCategoryId);
    if (!categoryId) return "";

    const cat = categories.find((c) => String(c.id) === String(categoryId));
    const children = Array.isArray(cat?.childList) ? cat.childList : [];
    if (children.length > 0) {
      return children.map((s) => String(s.id)).join(",");
    }
    return String(categoryId);
  };

  // --------------- DISTRICT (DYNAMIC API) ---------------
  const endpoint = "department/fetchDistrictDemography";
  const reactapp = `${process.env.REACT_APP_API_URL}/${endpoint}`;
  const checkPmsIdsExist = async (rowsList) => {
    const map = {};

    await Promise.all(
      rowsList.map(async (r) => {
        const pmsId = r.pmsId;
        if (!pmsId) return;

        try {
          const res = await api.get(`/api/inventory/pmsId/${pmsId}`);
          const { unwrapApiResponse } = await import("../../utils/apiResponse");
          map[pmsId] = unwrapApiResponse(res.data) === true;
        } catch (e) {
          console.error("PMS check failed for", pmsId, e);
          map[pmsId] = false; // safe default
        }
      })
    );

    setPmsExistMap(map);
  };

  useEffect(() => {
    const fetchDistricts = async () => {
      try {
        const response = await api.get(reactapp);
        const { unwrapDataTable } = await import("../../utils/apiResponse");
        const aaData = unwrapDataTable(response.data).aaData;
        if (Array.isArray(aaData)) {
          const mappedDistricts = aaData.map((item) => ({
            districtId: item.demoGraphyId,
            districtName: item.demoGraphyNameEnglish,
          }));
          setDynamicDistricts(mappedDistricts);
        } else {
          console.error("API response is not an array:", response.data);
          setDynamicDistricts([]);
        }
      } catch (error) {
        console.error("Error fetching districts:", error);
        alert("Failed to load districts. Please refresh the page.");
      } finally {
        setIsDistrictLoading(false);
      }
    };

    fetchDistricts();
  }, [reactapp]);

 
  const fetchList = async () => {
    setLoading(true);

    try {
      const categoryCsv = buildCategoryCsv();

      const { list, totalRecords } = await fetchSHGProductDetails({
        categoryCsv,
        search: search.trim(),
        district: districtId || "",
        minLimit: page * size,
        maxLimit: size,
      });

      const mappedRows = Array.isArray(list)
        ? list.map(mapInventoryToRow)
        : [];

      setRows(mappedRows);
      checkPmsIdsExist(mappedRows);

      setTotalElements(totalRecords || 0);
    } catch (e) {
      console.error("Fetch SHG product details failed", e);
      setRows([]);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, [page, size, categoryId, subCategoryId, districtId, search]);

  // --------------- RENDER ---------------
  return (
    <Container
      fluid
      className="p-4"
      style={{ backgroundColor: "#fff0f6", minHeight: "100vh" }}
    >
      <h3 className="mb-3" style={{ color: "#d63384", fontWeight: "bold" }}>
        Add Inventory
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
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.categoryName}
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
            disabled={!subcats.length}
          >
            <option value="">All Subcategories</option>
            {subcats.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Form.Select>
        </Col>

        <Col md={3}>
          <Form.Label>District</Form.Label>
          <Form.Select
            value={districtId}
            onChange={(e) => {
              setDistrictId(e.target.value);
              setPage(0);
            }}
            style={{ borderColor: "#d63384", color: "#d63384" }}
          >
            <option value="">
              {isDistrictLoading ? "Loading Districts..." : "Select District"}
            </option>
            {!isDistrictLoading &&
              dynamicDistricts.map((d) => (
                <option key={d.districtId} value={d.districtId}>
                  {d.districtName}
                </option>
              ))}
          </Form.Select>
        </Col>
      </Row>

      <Row className="mb-3 align-items-end">
        <Col md={6}>
          <Form.Label>Search</Form.Label>
          <InputGroup>
            <Form.Control
              placeholder="Search by product, description, keywords, SHG name or SHG code"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setPage(0);
                  fetchList();
                }
              }}
              style={{ borderColor: "#d63384" }}
            />
            {/* <Button
              variant="dark"
              onClick={() => {
                setPage(0);
                fetchList();
              }}
            >
              Search
            </Button> */}
            <Button
              style={{
                backgroundColor: "#ff66a3",
                border: "none",
                marginLeft: 10,
                fontWeight: "500",
              }}
              onClick={() => {
                setPage(0);
                fetchList();
              }}
            >
              Search
            </Button>
          </InputGroup>
        </Col>

        <Col md={3} className="mt-2">
          <Button
            variant="outline-danger"
            onClick={() => {
              setCategoryId("");
              setSubCategoryId("");
              setDistrictId("");
              setSearch("");

              setPage(0); //  important for refresh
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
          data: rows,
          loading,
          search,
          setSearch: (val) => {
            setSearch(val);
            setPage(0);
          },
          pageSize: size,
          setPageSize: (val) => {
            setSize(Number(val));
            setPage(0);
          },
          currentPage: page + 1,
          totalRecords: totalElements,
          setCurrentPage: (p) => setPage(p - 1),
          disableSearch: true,
        }}
      />



    </Container>
  );
}

export default AddInventoryList;
