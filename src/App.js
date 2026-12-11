// App.js
import React, { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Layout from "./layout/Layout";
import { AuthProvider } from "./context/AuthContext";
import { WishlistProvider } from "./context/WishlistContext";
import ProtectedRoute from "./components/ProtectedRoute";
import "./App.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./i18n";
import "leaflet/dist/leaflet.css";


// ─── Eagerly loaded (above-fold, critical path) ────────────────────────────
import Home from "./pages/Home";

// ─── Lazy loaded pages (code-split, loaded on demand) ──────────────────────
const ProductList = lazy(() => import("./pages/ProductList"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Cart = lazy(() => import("./pages/Cart"));
const UserTypeSelection = lazy(() => import("./pages/UserTypeSelection"));
const Signup = lazy(() => import("./pages/Signup"));
const Login = lazy(() => import("./pages/Login/Login"));
const LoginWithOTP = lazy(() => import("./pages/Login/LoginWithOTP"));
const RegistrationForm = lazy(() => import("./components/RegistrationForm/RegistrationForm"));
const AdminLayout = lazy(() => import("./layout/AdminLayout"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Shginformation = lazy(() => import("./pages/Admin/SHG/Shginformation"));
const OrderHistory = lazy(() => import("./pages/OrderHistory"));
const WishlistPage = lazy(() => import("./pages/Wishlist/WishlistPage"));
const BuyersList = lazy(() => import("./pages/Admin/Buyers/BuyersList"));
const PurchaseRequest = lazy(() => import("./pages/Admin/PurchaseRequest/PurchaseRequest"));
const SHGProductMappingApproval = lazy(() => import("./pages/Admin/SHG/SHGProductMappingApproval"));
const SHGProductMappingListSHG = lazy(() => import("./pages/Admin/SHG/SHGProductMappingListSHG"));
const OfficerInformation = lazy(() => import("./pages/Admin/OfficersInfo/OfficerInformation"));
const CreateOfficer = lazy(() => import("./pages/Admin/OfficersInfo/CreateOfficer"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPassword/ForgotPasswordPage"));
const ChangePassword = lazy(() => import("./pages/ForgotPassword/ChangePassword"));
const AddInventoryForm = lazy(() => import("./pages/Inventory/AddInventoryForm"));
const AddInventoryList = lazy(() => import("./pages/Inventory/AddInventoryList"));
const ViewInventory = lazy(() => import("./pages/Inventory/ViewInventory"));
const FaqManagement = lazy(() => import("./pages/Admin/FaqManagement"));
const AddProduct = lazy(() => import("./pages/Admin/Product/AddProduct"));
const ManageProduct = lazy(() => import("./pages/Admin/Product/ManageProduct"));
const AddProductCategory = lazy(() => import("./pages/Admin/Category/AddProductCategory"));
const AddActivity = lazy(() => import("./pages/Admin/Activity/AddActivity"));
const ManageActivity = lazy(() => import("./pages/Admin/Activity/ManageActivity"));
const ManageActivityCategory = lazy(() => import("./pages/Admin/Activity/ManageActivityCategory"));
const AddActivityCategory = lazy(() => import("./pages/Admin/Activity/AddActivityCategory"));
const ActivityList = lazy(() => import("./pages/Admin/Activity/ActivityList"));
const MpMartMis1Report = lazy(() => import("./pages/Admin/Report/MpMartMis1Report"));
const ManageCategory = lazy(() => import("./pages/Admin/Category/ManageCategory"));
const ShgProductMapping = lazy(() => import("./pages/Admin/SHG/ShgProductMapping"));
const PaymentInfo = lazy(() => import("./pages/PaymentInfo"));
const CheckoutDetails = lazy(() => import("./pages/CheckoutDetails"));
const EditProfile = lazy(() => import("./pages/EditProfile/EditProfile"));
const OdopDistrictForm = lazy(() => import("./components/OdopDistrictForm"));
const OdopDemography = lazy(() => import("./pages/OdopDemography"));
const OdopDemographyDetail = lazy(() => import("./pages/OdopDemographyDetail"));
const AboutUs = lazy(() => import("./pages/AboutUs"));
const TermsConditions = lazy(() => import("./pages/TermsConditions"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const ContactUs = lazy(() => import("./pages/ContactUs"));
const PaymentResult = lazy(() => import("./pages/Payments/PaymentResult"));
const SpPaymentResult = lazy(() => import("./pages/Payments/SpPaymentResult"));
const EditProductPage = lazy(() => import("./pages/Admin/SHG/EditProductPage "));
const EditInventory = lazy(() => import("./pages/Inventory/EditInventory"));
const AddWarehousePage = lazy(() => import("./pages/Admin/AddWarehouse/AddWarehousePage"));
const ViewWarehousesPage = lazy(() => import("./pages/Admin/AddWarehouse/ViewWarehousesPage"));
const ShgRegistrationReport = lazy(() => import("./pages/Admin/Report/ShgRegistrationReport"));
const ProductPublishedReport = lazy(() => import("./pages/Admin/Report/ProductPublishedReport"));
const InventorySummaryReport = lazy(() => import("./pages/Admin/Report/InventorySummaryReport"));
const OrderSummaryReport = lazy(() => import("./pages/Admin/Report/OrderSummaryReport"));
const CollectionReport = lazy(() =>
  import("./pages/Admin/Report/CollectionReport")
);
const DisbursementReport = lazy(() =>
  import("./pages/Admin/Report/DisbursementReport")
);
const PaymentPolicy = lazy(() => import("./pages/PaymentPolicy/PaymentPolicy"));
const TrendingProductsPage = lazy(() => import("./pages/TrendingProductsPage"));
const AllCategoriesPage = lazy(() => import("./pages/AllCategoriesPage"));
const ViewReceipt = lazy(() => import("./pages/Admin/Receipt/ViewReceipt"));
const ReceiptPrintView = lazy(() => import("./pages/Admin/Receipt/ReceiptPrintView"));
const ViewInventorySHG = lazy(() => import("./pages/Admin/SHG/ViewInventorySHG"));
const ShgPaymentDetails = lazy(() => import("./pages/Admin/ShgPaymentDetails/ShgPaymentDetails"));
const ViewSanctionOrders = lazy(() => import("./pages/Admin/SanctionOrder/ViewSanctionOrders"));
const AddService = lazy(() => import("./pages/Admin/AddService/AddService"));
const ViewAllServices = lazy(() =>
  import("./pages/Admin/AddService/ViewAllServices")
);
const ServiceProviderApprovalList = lazy(() =>
  import("./pages/Admin/ServiceProviderApprovalList/ServiceProviderApprovalList")
);
const ServicesApprovalList = lazy(() =>
  import("./pages/Admin/ServiceProviderApprovalList/ServicesApprovalList")
);

const DistrictServiceRequest = lazy(() =>
  import("./pages/Admin/DistrictServiceRequest/DistrictServiceRequest")
);

const ServiceRequestList = lazy(() =>
  import("./pages/Admin/DistrictServiceRequest/ServiceRequestList")
);

const GoToUnipayPortal = lazy(() =>
  import("./pages/GoToUnipayPortal")
);
const RetryFailedPayments = lazy(() =>
  import("./pages/Admin/ShgPaymentDetails/RetryFailedPayments")
);
// ─── Service Provider Dashboard (Testing) ──────────────────────
const SpDashboard = lazy(() => import("./pages/ServiceProvider/SpDashboard"));

// ─── Loading fallback ──────────────────────────────────────────────────────
const PageLoader = () => (
  <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <>
      <AuthProvider>
        <WishlistProvider>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Home Page */}
            <Route path="/" element={<Layout><Home /></Layout>} />

            {/* Odop Page */}
            <Route path="/odop" element={<Layout><OdopDemography /></Layout>} />
            <Route path="/odop-detail/:districtName" element={<OdopDemographyDetail />} />

            {/* Categories */}
            <Route path="/productlist/:categoryId" element={<Layout><ProductList /></Layout>} />
            <Route path="/productlist/:categoryId/:subCategoryId" element={<Layout><ProductList /></Layout>} />
            <Route path="/productlist/:categoryId/:subCategoryId/:productIds" element={<Layout><ProductList /></Layout>} />

            {/* Product Details */}
            <Route path="/productdetails/:productId" element={<Layout><ProductDetails /></Layout>} />

            {/* Cart */}
            <Route path="/cart" element={<Layout><Cart /></Layout>} />
            <Route path="/wishlist" element={<ProtectedRoute><Layout><WishlistPage /></Layout></ProtectedRoute>} />
            <Route path="/paymentpolicy" element={<Layout><PaymentPolicy /></Layout>} />

            {/* Checkout */}
            <Route path="/checkout" element={<Layout><Checkout /></Layout>} />
            <Route path="/checkoutDetails" element={<Layout><CheckoutDetails /></Layout>} />
            <Route path="/orderhistory" element={<Layout><OrderHistory /></Layout>} />
            <Route path="/paymentinfo" element={<Layout><PaymentInfo /></Layout>} />

            {/* User Type Selection */}
            <Route path="/usertypeselection" element={<Layout><UserTypeSelection /></Layout>} />
            <Route path="/signup" element={<Layout><Signup /></Layout>} />
            <Route path="/payment/result" element={<PaymentResult />} />
            <Route path="/sp-payment/result" element={<SpPaymentResult />} />

            {/* Login */}
            <Route path="/login" element={<Login />} />
            <Route path="/forgotpassword" element={<ForgotPasswordPage />} />
            <Route path="/loginwithotp" element={<LoginWithOTP />} />

            <Route path="/change-password-otp" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
            <Route path="/changepassword" element={<ProtectedRoute><Layout><ChangePassword /></Layout></ProtectedRoute>} />

            {/* Service Provider Dashboard (Testing) */}
            <Route path="/sp/dashboard" element={<SpDashboard />} />  

            {/* Static Pages */}
            <Route path="/aboutus" element={<Layout><AboutUs /></Layout>} />
            <Route path="/termandcondition" element={<Layout><TermsConditions /></Layout>} />
            <Route path="/privacypolicy" element={<Layout><PrivacyPolicy /></Layout>} />
            <Route path="/contactus" element={<Layout><ContactUs /></Layout>} />
            <Route path="/trendingproductpage" element={<Layout><TrendingProductsPage /></Layout>} />
            <Route path="/categories" element={<Layout><AllCategoriesPage /></Layout>} />

            {/* Edit Profile */}
            <Route path="/edit-profile" element={<ProtectedRoute><Layout><EditProfile /></Layout></ProtectedRoute>} />
            <Route path="/faqsmanage" element={<ProtectedRoute><Layout><FaqManagement /></Layout></ProtectedRoute>} />

            {/* SHG Registration */}
            <Route path="/shgregister" element={<Layout><RegistrationForm /></Layout>} />

            {/* Admin Routing */}
            <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="viewSHG" element={<Shginformation />} />
              <Route path="buyersList" element={<BuyersList />} />
              <Route path="requirementListUser" element={<PurchaseRequest />} />
              <Route path="shgProductMapping" element={<ShgProductMapping />} />
              <Route path="shgProductMappingApproval" element={<SHGProductMappingApproval />} />
              <Route path="shgProductMappingList" element={<SHGProductMappingApproval />} />
              <Route path="shgProductMappingList/edit/:id" element={<EditProductPage />} />
              <Route path="shgProductMappingListSHG" element={<SHGProductMappingListSHG />} />
              <Route path="viewInventorySHG" element={<ViewInventorySHG />} />
              <Route path="viewMyDepartmentUser" element={<OfficerInformation />} />
              <Route path="addDepartmentUser" element={<CreateOfficer />} />
              <Route path="manageProduct" element={<ManageProduct />} />
              <Route path="addProduct" element={<AddProduct />} />
              <Route path="manageCategory" element={<ManageCategory />} />
              <Route path="addProductCategory" element={<AddProductCategory />} />
              <Route path="memberActivityList" element={<ActivityList />} />
              <Route path="manageActivity" element={<ManageActivity />} />
              <Route path="addActivity" element={<AddActivity />} />
              <Route path="activityCategory" element={<ManageActivityCategory />} />
              <Route path="addCategory" element={<AddActivityCategory />} />
              <Route path="MpMartMis1" element={<MpMartMis1Report />} />
              <Route path="changepasswordadmin" element={<ChangePassword />} />
              <Route path="addinventory" element={<AddInventoryList />} />
              <Route path="addinventoryform" element={<AddInventoryForm />} />
              <Route path="addinventoryform/:id" element={<AddInventoryForm />}/>
              <Route path="viewinventory" element={<ViewInventory />} />
              <Route path="faqsmanage" element={<FaqManagement />} />
              <Route path="edit-inventory" element={<EditInventory />} />
              <Route path="odopDistrictForm" element={<OdopDistrictForm />} />
              <Route path="addWarehouse" element={<AddWarehousePage />} />
              <Route path="viewWarehouse" element={<ViewWarehousesPage />} />
              <Route path="viewAllReceipt" element={<ViewReceipt />} />
              <Route path="shgPaymentDetails" element={<ShgPaymentDetails />} />
              <Route path="sanctionOrders" element={<ViewSanctionOrders />} />
              <Route path="retryFailedPayments" element={<RetryFailedPayments />} />
              <Route path="addService" element={<AddService />} />
              <Route path="goToUnipayPortal" element={<GoToUnipayPortal />} />

         <Route path="view-services" element={<ViewAllServices />} />
              <Route path="serviceProviderApprovalList" element={<ServiceProviderApprovalList />}/>
                 
                 <Route path="serviceRequest" element={<DistrictServiceRequest />}/>
                 <Route path="serviceRequestList" element={<ServiceRequestList />}/>

                 <Route path="servicesApprovalList" element={<ServicesApprovalList />}/>
              <Route path="edit-profile" element={<EditProfile />} />
              <Route path="shgRegistrationReport" element={<ShgRegistrationReport />} />
              <Route path="productPublishedReport" element={<ProductPublishedReport />} />
              <Route path="inventorySummaryReport" element={<InventorySummaryReport />} />
              <Route path="orderSummaryReport" element={<OrderSummaryReport />} />
              <Route
                path="collectionReport"
                element={<CollectionReport />}
              />
              <Route
                path="disbursementReport"
                element={<DisbursementReport />}
              />
              <Route path="receipt/ShowReceiptPdf/:receiptNo" element={<ReceiptPrintView />} />
            </Route>
          </Routes>
        </Suspense>
        </WishlistProvider>
      </AuthProvider>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        theme="colored"
        pauseOnHover
        newestOnTop
        closeOnClick
      />
    </>
  );
}

export default App;
