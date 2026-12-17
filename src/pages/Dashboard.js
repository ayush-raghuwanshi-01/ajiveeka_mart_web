import React, { useContext, useEffect, useState } from "react";
import api from "../services/api";
import { Container, Row, Col, Card } from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";
import StatCard from "../components/StatCard";
import ConversionChart from "../components/ConversionChart";
import ViewMoreButton from "./Dashboard/ViewMoreButton";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from "recharts";
const BASE_URL = `${process.env.REACT_APP_API_URL}`;

const API_ENDPOINTS = {
  DEPARTMENT: "/admin1/admin_dashboard",
  SHG: "/admin1/shg/dashboard",
  WAREHOUSE: "/admin1/warehouse/sales_report"
};
// Chart data

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#a83279", "#375e97", "#fb6542"];

// API still returns order-style keys; counts are item-wise — map only for display.
const CONVERSION_LABELS = {
  "Add to Cart": "Cart Items",
  "Order Placed": "Items Ordered",
  "Deliver Order": "Items Delivered",
  "Return Order": "Items Returned",
  "Cancel Order": "Items Cancelled",
  "Pending Order": "Items Pending",
};

const toConversionLabel = (key) => CONVERSION_LABELS[key] || key;

// Table data examples
const totalOrdersData = [
  { orderNumber: "ORD001", paidAmount: 500 },
  { orderNumber: "ORD002", paidAmount: 1200 },
  { orderNumber: "ORD003", paidAmount: 750 },
];

const cancelledOrdersData = [
  { orderNumber: "ORD201", returnAmount: "1000", returnReason: "Price is high for Product" },
  { orderNumber: "ORD202", returnAmount: "500", returnReason: "Wrong Item" },
];

const returnedOrdersData = [
  { orderNumber: "ORD201", returnAmount: "1000", returnReason: "Damaged Product" },
  { orderNumber: "ORD202", returnAmount: "500", returnReason: "Wrong Item" },
];

// Table columns
const totalOrdersColumns = [
  { key: "sno", label: "S.No." },
  { key: "orderNumber", label: "Order Number" },
  { key: "paidAmount", label: "Paid Amount" },
];

const cancelledOrdersColumns = [
  { key: "sno", label: "S.No." },
  { key: "orderNumber", label: "Order Number" },
  { key: "returnAmount", label: "Return Amount" },
  { key: "returnReason", label: "Return Reason" },
];

const returnedOrdersColumns = [
  { key: "sno", label: "S.No." },
  { key: "orderNumber", label: "Order Number" },
  { key: "returnAmount", label: "Return Amount" },
  { key: "returnReason", label: "Return Reason" },
];
const DETAIL_ENDPOINTS = {
  TOTAL: "/admin1/viewconfirmed",
  CANCELLED: "/admin1/viewcancelled",
  RETURNED: "/admin1/viewreturned",
};

const Dashboard = () => {

  const { user } = useContext(AuthContext);
  const role = user?.role;
const [dashboardData, setDashboardData] = useState(null);
const [confirmedOrders, setConfirmedOrders] = useState([]);
const [cancelledOrders, setCancelledOrders] = useState([]);
const [returnedOrders, setReturnedOrders] = useState([]);
const [barData, setBarData] = useState([]);
const [pieData, setPieData] = useState([]);
const [areaData, setAreaData] = useState([]);
const [totalSale, setTotalSale] = useState(0);
const [totalOrders, setTotalOrders] = useState(0);
const [cancelCount, setCancelCount] = useState(0);
const [returnCount, setReturnCount] = useState(0);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);
const [totalShg, setTotalShg] = useState(0);
useEffect(() => {
  if (!role) return;

  const fetchDashboardData = async () => {
    setLoading(true);
setError(null);
    try {
      const endpoint =
        role === "ROLE_SHG"
          ? API_ENDPOINTS.SHG
          : API_ENDPOINTS.DEPARTMENT;

      const res = await api.get(
  `${BASE_URL}${endpoint}`,
  { withCredentials: true }
);

      // dual-read: ApiResponse.data or legacy bare DTO
      const body = res.data;
      const data =
        body && typeof body === "object" && "status" in body
          ? body.data || {}
          : body || {};

      /* ===== Summary Cards ===== */
      setTotalSale(data.totalSaleAmount || 0);
      setTotalOrders(data.conversionStats?.["Order Placed"] || 0);
      setCancelCount(data.conversionStats?.["Cancel Order"] || 0);
      setReturnCount(data.conversionStats?.["Return Order"] || 0);
setTotalShg(data.totalShg || 0);
      /* ===== Bar Chart ===== */
      setBarData(
        (data.districtProductCounts || []).map(d => ({
          district: d.districtName,
          count: d.totalProductCount,
        }))
      );

      /* ===== Pie Chart ===== */
      setPieData(
        (data.topCategories || []).map(c => ({
          name: c.categoryName,
          value: c.totalOrders,
        }))
      );

      /* ===== Area Chart ===== */
      setAreaData(
        Object.entries(data.conversionStats || {}).map(
          ([name, value]) => ({ name: toConversionLabel(name), value })
        )
      );

    } catch (err) {
  if (err.response?.status === 401) {
    setError("Session expired. Please login again.");
  } else if (err.response?.status === 403) {
    setError("You are not authorized to view this dashboard.");
  } else {
    setError("Failed to load dashboard data.");
  }
} finally {
  setLoading(false);
}
  };

  fetchDashboardData();
}, [role]);

  return (
 <Container fluid className="dashboard-container">
    <div className="dashboard-header mb-4">
  <h2>Dashboard</h2>
  <p className="text-muted">Overview of sales & order items</p>
</div>
<Row className="mb-4">
  
   <Col md={3}>
    <StatCard
      icon="₹"
      iconBg="bg-purple"
      status="Overall"
      statusVariant="secondary"
      title="Total Sale"
     value={`₹${totalSale.toLocaleString("en-IN")}`}
    //  subtitle="Overall sales till date"
    //  trend="12% from last month"
     // trendType="up"
    />
  </Col>

  <Col md={3}>
    <StatCard
      icon="🧾"
      iconBg="bg-green"
      status="Items"
      statusVariant="success"
      title="Items Ordered"
    value={totalOrders.toLocaleString("en-IN")}
      // subtitle="Confirmed order items"
      // trend="8% from last month"
     // trendType="up"
    />
    
  </Col>

  <Col md={3}>
    <StatCard
      icon="❌"
      iconBg="bg-orange"
      status="Cancelled"
      statusVariant="warning"
      title="Items Cancelled"
   value={cancelCount.toLocaleString("en-IN")}
      // subtitle="Order items cancelled by users"
      // trend="15% from last month"
      // trendType="down"
    />
    
  </Col>

  <Col md={3}>
    <StatCard
      icon="↩️"
      iconBg="bg-red"
      status="Returned"
      statusVariant="danger"
      title="Items Returned"
      value={returnCount.toLocaleString("en-IN")}
      // subtitle="Order items returned"
      // trend="5% from last month"
      // trendType="down"
    />
  
  </Col>

  {role !== "ROLE_SHG" && (
 <Col md={3} className="mt-4">
    <StatCard
      icon="👥"
      iconBg="bg-blue"
      status="Groups"
      statusVariant="primary"
      title="Total SHGs"
      value={totalShg.toLocaleString("en-IN")}
    />
  </Col>
)}
</Row>


      {/* Charts */}
      <Row>
    <Col md={6}>
  <Card className="analytics-card mb-4">
    {/* Header */}
    <div className="analytics-header">
      <div>
        <h6 className="analytics-title">Sum of Product Count by District</h6>
        <div className="analytics-legend">
          <span className="legend-dot"></span>
          <span>Product Count</span>
        </div>
      </div>

      
    </div>

    {/* Chart */}
    <ResponsiveContainer width="100%" height={260}>
      <BarChart
        data={barData}
        margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
      >
        <XAxis
          dataKey="district"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "#9ca3af" }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "#9ca3af" }}
        />
        <Tooltip
          contentStyle={{
            borderRadius: 10,
            border: "none",
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            fontSize: 12,
          }}
        />
        <Bar
          dataKey="count"
          fill="#f97316"
          radius={[6, 6, 0, 0]}
          barSize={18}
        />
      </BarChart>
    </ResponsiveContainer>
  </Card>
</Col>


        <Col md={6}>
  <Card className="donut-card mb-4">
    {/* Header */}
    <div className="donut-header">
      <h6>Top Categories</h6>
      <span className="see-all">See All</span>
    </div>

    <div className="donut-body">
      {/* Donut Chart */}
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={pieData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={85}
            paddingAngle={4}
          >
            {pieData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>

      {/* Center Text */}
      <div className="donut-center">
        <p>Total Items</p>
        <h3>
          {pieData.reduce((sum, item) => sum + item.value, 0).toLocaleString("en-IN")}
        </h3>
      </div>
    </div>

    {/* Legend List */}
    <div className="donut-legend">
      {pieData.slice(0, 4).map((item, index) => (
        <span key={index} className="legend-item">
          <span
            className="legend-color"
            style={{ backgroundColor: COLORS[index % COLORS.length] }}
          ></span>
          <span className="legend-name">{item.name}</span>
     
        </span>
      ))}
    </div>
  </Card>
</Col>

      </Row>

      {/* Conversion Rate Area Chart */}

    {role === "ROLE_DEPARTMENT" && (
  <Row>
  

    <Col md={12}>
      <Card className="p-3 mb-4">
        <h6 className="mb-3">Conversion rate by item status</h6>
        <ConversionChart data={areaData} />
      </Card>
    </Col>
  </Row>
)}


     {role === "ROLE_SHG" && (
  <Row>
    <Col md={12}>
      <Card className="p-3 mb-4">
        <h6 className="mb-3">Conversion rate by item status</h6>
        <ConversionChart data={areaData} />
      </Card>
    </Col>
  </Row>
)}

{role === "ROLE_WAREHOUSE" && (
  <Row>
    <Col md={12}>
      <Card className="p-3 mb-4">
        <h6 className="mb-3">Conversion rate by item status</h6>
        <ConversionChart data={areaData} />
      </Card>
    </Col>
  </Row>
)}

    </Container>
  );
};

export default Dashboard;
