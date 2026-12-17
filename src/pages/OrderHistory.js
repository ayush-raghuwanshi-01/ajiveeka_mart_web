import React, { useState, useEffect } from "react";
import { FaHome, FaUserAlt, FaFileInvoice, FaSearch, FaBoxOpen, FaShoppingBag, FaFilter, FaTimes, FaUniversity } from "react-icons/fa";
import InvoiceView from "./orders/InvoiceView";
import { fetchUserOrders } from "../services/orderService";
import { useAuth } from "../context/AuthContext";
import { fetchItemCancellationId } from "../services/orderCancellationService";
import api from "../services/api";
import { useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import { fetchBranchesByIfsc, fetchCustomerBankDetails, fetchWcdBanks, saveCustomerBankDetails, setDefaultCustomerBankDetails } from "../services/customerBankDetailsService";
import {
  IFSC_REGEX,
  ACCOUNT_NO_REGEX,
  isRepeatedDigitAccount,
  escapeHtml,
  validateImageFile,
} from "../utils/validationConstants";

const BASE_URL = process.env.REACT_APP_API_URL;
const IMAGE_URL = process.env.REACT_APP_IMAGE_BASE_URL;
const API_URL = process.env.REACT_APP_API_URL;

const STATUS_CONFIG = {
  delivered:      { label: "Delivered",      color: "#16a34a", bg: "#dcfce7", border: "#bbf7d0" },
  cancelled:      { label: "Cancelled",      color: "#dc2626", bg: "#fee2e2", border: "#fecaca" },
  payment_failed: { label: "Payment Failed", color: "#b45309", bg: "#fef3c7", border: "#fde68a" },
  confirmed:      { label: "Confirmed",      color: "#0369a1", bg: "#e0f2fe", border: "#bae6fd" },
  pending:        { label: "Pending",        color: "#d97706", bg: "#fffbeb", border: "#fde68a" },
  processing:     { label: "Processing",     color: "#7c3aed", bg: "#ede9fe", border: "#ddd6fe" },
  shipped:        { label: "Shipped",        color: "#0891b2", bg: "#cffafe", border: "#a5f3fc" },
  in_transit:     { label: "In Transit",     color: "#0891b2", bg: "#cffafe", border: "#a5f3fc" },
  returned:       { label: "Returned",       color: "#6b7280", bg: "#f3f4f6", border: "#e5e7eb" },
};

const getStatusCfg = (status) => {
  const key = (status || "").toLowerCase().replace(/\s+/g, "_");
  return STATUS_CONFIG[key] || { label: status || "Unknown", color: "#6b7280", bg: "#f3f4f6", border: "#e5e7eb" };
};

const StatusBadge = ({ status }) => {
  const { t } = useTranslation();
  const key = (status || "").toLowerCase().replace(/\s+/g, "_");
  const cfg = getStatusCfg(status);
  const label = STATUS_CONFIG[key] ? t(`ui.status.${key}`) : (status || t("ui.status.unknown"));
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, background:cfg.bg, color:cfg.color,
      border:`1px solid ${cfg.border}`, borderRadius:20, padding:"4px 12px",
      fontSize:12, fontWeight:700, letterSpacing:0.3, whiteSpace:"nowrap" }}>
      <span style={{ width:7, height:7, borderRadius:"50%", background:cfg.color, flexShrink:0 }} />
      {label}
    </span>
  );
};

/** Shared API → UI row mapper (initial load + post-cancel refresh). */
const mapOrdersToUi = (arr) => {
  const list = Array.isArray(arr) ? arr : [];
  const ou = JSON.parse(localStorage.getItem("user") || "{}");
  const ui = list.flatMap((o) => (o.items || []).map((item) => {
    let img = (item.image || "").replace(/^\/+/, "");
    if (img.startsWith("images/")) img = img.substring("images/".length);
    const finalImg = img ? `${API_URL}/${img}` : `${IMAGE_URL}/images/AAJEEVIKALOGO.png`;
    const statusRaw =
      item.itemStatus?.statusName ||
      item.statusName ||
      (item.cancelled ? "cancelled" : o.orderStatusName);
    const status =
      (statusRaw || "").toLowerCase() === "cancelled" || item.cancelled
        ? "cancelled"
        : statusRaw;
    return {
      id: o.orderId,
      uniqueKey: `${o.orderId}-${item.orderItemId}`,
      orderNumber: o.orderNumber,
      inventoryId: item.inventoryId,
      itemId: item.orderItemId,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      listingPrice: item.unitPrice,
      sellingPrice: item.totalPrice,
      total: o.totalAmount,
      image: finalImg,
      date: o.orderDate ? o.orderDate.split("T")[0] : "",
      status,
      address: "Default Address",
      customer: "Customer -" + (ou.username || ""),
      phone: "0000000000",
      totalFees: 0,
      payment:
        o.paymentMethodId == 1
          ? "Cash on Delivery"
          : o.paymentMethodId == 2
            ? "Online Payment"
            : "Unknown",
    };
  }));
  ui.sort((a, b) => new Date(b.date) - new Date(a.date));
  return ui;
};

const OrderHistory = () => {
  const { t } = useTranslation();
  const location = useLocation();
   const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders]                         = useState([]);
  const [itemCount, setItemCount]                   = useState(0);
  const [search, setSearch]                         = useState("");
  const [statusFilter, setStatusFilter]             = useState("");
  const [yearFilter, setYearFilter]                 = useState("");
  const [selectedOrder, setSelectedOrder]           = useState(null);
  const [invoiceOrder, setInvoiceOrder]             = useState(null);
  const [rating, setRating]                         = useState(0);
  const [review, setReview]                         = useState("");
  const [reviewImages, setReviewImages]             = useState([]);
  const [existingFeedback, setExistingFeedback]     = useState(null);
  const [loadingFeedback, setLoadingFeedback]       = useState(false);
  const [showRefundModal, setShowRefundModal]       = useState(false);
  const [refundForm, setRefundForm]                 = useState({
    orderId:"", referenceId:"", refundSource:"cancel",
    refundMethod:"source_payment", refundAmount:"", transactionReference:"",
  });
  const [customerDetails, setCustomerDetails]       = useState(null);
  const [loadingCustomer, setLoadingCustomer]       = useState(false);
  const [orderItemDetails, setOrderItemDetails]     = useState([]);
  const [cancellationReasons, setCancellationReasons] = useState([]);
  const [returnReasons, setReturnReasons]           = useState([]);
  const [shippingAddress, setShippingAddress]       = useState("");
  const [showMobileFilter, setShowMobileFilter]     = useState(false);

  const [showBankModal, setShowBankModal] = useState(false);
  const [bankDetails, setBankDetails] = useState([]);
  const [loadingBankDetails, setLoadingBankDetails] = useState(false);
  const [savingBankDetails, setSavingBankDetails] = useState(false);
  const [bankForm, setBankForm] = useState({
    bankName: "",
    branchName: "",
    ifscCode: "",
    accountNo: "",
    confirmAccountNo: "",
    isDefault: false
  });
  const [settingDefaultBank, setSettingDefaultBank] = useState(false);
  // bank bank name fetch
  const [wcdBanks, setWcdBanks] = useState([]);
  const [loadingWcdBanks, setLoadingWcdBanks] = useState(false);

  const [branchList, setBranchList] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(false);

  const [showAddBankForm, setShowAddBankForm] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState({});   // { [orderNumber]: boolean }
  const loadBankDetails = async () => {
    try {
      setLoadingBankDetails(true);

      const data = await fetchCustomerBankDetails();

      setBankDetails(data);
    } catch (error) {
      console.error("Failed to load bank details:", error);

      Swal.fire(
        "Error",
        "Unable to load bank details.",
        "error"
      );
    } finally {
      setLoadingBankDetails(false);
    }
  };
  
  const handleBankFormChange = (e) => {
  const { name, value, type, checked } = e.target;

  setBankForm((prev) => ({
    ...prev,
    [name]: type === "checkbox" ? checked : value
  }));
};

    const handleSaveBankDetails = async (e) => {
      e.preventDefault();

      if (!bankForm.bankName.trim()) {
        Swal.fire("Validation", "Please enter bank name.", "warning");
        return;
      }

      if (!bankForm.branchName.trim()) {
        Swal.fire("Validation", "Please select branch name.", "warning");
        return;
      }

      if (!bankForm.ifscCode.trim()) {
        Swal.fire("Validation", "Please enter IFSC code.", "warning");
        return;
      }
      if (!IFSC_REGEX.test(bankForm.ifscCode.trim().toUpperCase())) {
        Swal.fire(
          "Validation",
          "Please enter a valid IFSC code (for example SBIN0001234).",
          "warning",
        );
        return;
      }

      if (!bankForm.accountNo.trim()) {
        Swal.fire("Validation", "Please enter account number.", "warning");
        return;
      }

      if (bankForm.accountNo.length < 9) {
        Swal.fire(
          "Validation",
          "Account number must be at least 9 digits.",
          "warning"
        );
        return;
      }
      const acct = bankForm.accountNo.trim();
      if (!ACCOUNT_NO_REGEX.test(acct) || isRepeatedDigitAccount(acct)) {
        Swal.fire(
          "Validation",
          "Please enter a valid account number (9 to 18 digits, not all the same digit).",
          "warning",
        );
        return;
      }

      if (!bankForm.confirmAccountNo.trim()) {
        Swal.fire("Validation", "Please confirm account number.", "warning");
        return;
      }

      if (bankForm.accountNo !== bankForm.confirmAccountNo) {
        Swal.fire(
          "Validation",
          "Account number and confirm account number do not match.",
          "warning"
        );
        return;
      }

      try {
      setSavingBankDetails(true);

        // API response ko ek variable mein lein
        const res = await saveCustomerBankDetails({
          bankName: bankForm.bankName.trim(),
          branchName: bankForm.branchName.trim(),
          ifscCode: bankForm.ifscCode.trim().toUpperCase(),
          accountNo: bankForm.accountNo.trim(),
          confirmAccountNo: bankForm.confirmAccountNo.trim(),
          isDefault: bankForm.isDefault
        });

        await loadBankDetails();

        setBankForm({
          bankName: "", branchName: "", ifscCode: "", accountNo: "", confirmAccountNo: "", isDefault: false
        });

        setBranchList([]);
        setShowAddBankForm(false);

        Swal.fire(
          "Success",
          res.message || "Bank account added successfully.",
          "success"
        );

      } catch (error) {
        console.error("Save bank details error:", error);

        const message =
          error?.response?.data?.message ||
          (typeof error?.response?.data === "string"
            ? error.response.data
            : "Unable to save bank details.");

        Swal.fire("Error", message, "error");

      } finally {
        setSavingBankDetails(false);
      }
    };

    const handleSetDefaultBank = async (bankId) => {
    try {
      setSettingDefaultBank(true);

      await setDefaultCustomerBankDetails(bankId);

      await loadBankDetails();

      Swal.fire(
        "Success",
        "Default bank account updated successfully.",
        "success"
      );
    } catch (error) {
      console.error("Set default bank error:", error);

      const message =
        error?.response?.data?.message ||
        (typeof error?.response?.data === "string"
          ? error.response.data
          : "Unable to set default bank account.");

      Swal.fire("Error", message, "error");
    } finally {
      setSettingDefaultBank(false);
    }
  };
  const loadWcdBanks = async () => {
    try {
      setLoadingWcdBanks(true);

      const data = await fetchWcdBanks();

      setWcdBanks(data);
    } catch (error) {
      console.error("Failed to load WCD banks:", error);

      Swal.fire(
        "Error",
        "Unable to load bank list.",
        "error"
      );
    } finally {
      setLoadingWcdBanks(false);
    }
  };

  const loadBranchesByIfsc = async (ifsc) => {
    if (!ifsc || ifsc.trim().length === 0) {
      setBranchList([]);
      return;
    }

    try {
      setLoadingBranches(true);

      const data = await fetchBranchesByIfsc(
        ifsc.trim().toUpperCase()
      );

      setBranchList(data);
    } catch (error) {
      console.error("Failed to load branches:", error);

      setBranchList([]);

      Swal.fire(
        "Error",
        "Unable to load branch details.",
        "error"
      );
    } finally {
      setLoadingBranches(false);
    }
  };
  // TO ADD RETRY PAYMENT 

const handleRetryToPayment = async (order) => {
  if (!user?.userId) {
    Swal.fire({
      title: "Login Required",
      text: "Please login to proceed with checkout.",
      icon: "warning",
      confirmButtonText: "OK",
    });
    return;
  }

  navigate("/paymentinfo", {
    state: {
      fromOrderHistory: true,
      retryPayment: true,
      selectedOrder: order,
      // orderId: order.id,
      // orderItemId: order.itemId,
      // inventoryId: order.inventoryId,
      // quantity: order.quantity,
      // selectedAddressId: null,
    },
  });
};




  /* ── fetch customer ── */
  useEffect(() => { if (user?.userId && selectedOrder) fetchCustomerDetails(user.userId); }, [selectedOrder]);
  const fetchCustomerDetails = async (userId) => {
    try {
      setLoadingCustomer(true);
      const r = await api.get(`${API_URL}/mpmartv/getCustomerDetailsForEditPage`, { params:{userId}, withCredentials:true });
      if (r.data.status === true) setCustomerDetails(r.data.data);
    } catch(e){ console.error(e); } finally { setLoadingCustomer(false); }
  };

 /* ── fetch feedback ── */
useEffect(() => {
  if (!selectedOrder?.itemId) return;
  const run = async () => {
    setLoadingFeedback(true);
    setExistingFeedback(null);
    try {
      const r = await api.get(`${BASE_URL}/feedback/order-item/${selectedOrder.itemId}`);
      const feedbackData = r.data?.data;

      if (
        r.data?.status === true &&
        feedbackData &&
        Object.keys(feedbackData).length > 0 &&
        feedbackData.id != null
      ) {
        setExistingFeedback(feedbackData);
      } else {
        setExistingFeedback(null); // "No feedback submitted yet..." wale case mein ye chalega
      }
    } catch (e) {
      console.error("Error fetching feedback:", e);
    } finally {
      setLoadingFeedback(false);
    }
  };
  run();
}, [selectedOrder]);

  /* ── fetch orders ── */
  useEffect(() => {
    const userId = user?.userId; if (!userId) return;
    fetchUserOrders(userId).then((data) => {
      setOrders(mapOrdersToUi(data));
    }).catch((e)=>console.error(e));
  }, [user]);

  /* ── fetch cancellation & return reasons ── */
  useEffect(()=>{ api.get(`${BASE_URL}/api/cancellation/cancellation-reasons`).then(r=>{ const ok=r.data?.status===true||r.data?.status==="success"; if(ok) setCancellationReasons(r.data.data||[]); }).catch(console.error); },[]);
  useEffect(()=>{ api.get(`${BASE_URL}/api/cancellation/return-reasons`).then(r=>{ const ok=r.data?.status===true||r.data?.status==="success"; if(ok) setReturnReasons(r.data.data||[]); }).catch(console.error); },[]);

  /* ── shipping address ── */
  useEffect(()=>{
    const id=selectedOrder?.id;
    if(!id) return;
    api.get(`${API_URL}/api/invoice/${id}`).then(async (r)=>{
      const { unwrapApiResponse } = await import("../utils/apiResponse");
      let invoice = null;
      try { invoice = unwrapApiResponse(r.data); } catch { invoice = r.data?.data ?? null; }
      setShippingAddress(invoice?.shipToAddress);
    }).catch(console.error);
  },[selectedOrder]);

  /* ── item count ── */
  useEffect(()=>{
    if(!selectedOrder?.id) return;
    api.get(`/api/orders/${selectedOrder.id}`).then(async (r)=>{
      const { unwrapApiResponse } = await import("../utils/apiResponse");
      let order = null;
      try { order = unwrapApiResponse(r.data); } catch { order = r.data?.data ?? r.data; }
      setItemCount(order?.items?.length || 0);
    }).catch(console.error);
  },[selectedOrder?.id]);

  /* ── order item details ── */
  useEffect(()=>{
    if(!selectedOrder?.id||!selectedOrder?.itemId) return;
    const item = orders.find(o=>o.id===selectedOrder.id&&o.itemId===selectedOrder.itemId);
    if(item) loadOrderItemDetails([item]);
  },[selectedOrder?.id,selectedOrder?.itemId]);

  /* ── helpers ── */
  const orderList = Array.isArray(orders)?orders:[];
  const filteredOrders = orderList.filter(o=>{
    const ms=(o.productName||"").toLowerCase().includes(search.toLowerCase());
    const mst=!statusFilter||o.status===statusFilter;
    const my=!yearFilter||(o.date&&o.date.startsWith(yearFilter.toString()));
    return ms&&mst&&my;
  });


  /**
   * groupedOrders – array of { orderNumber, representative, subOrders }
   *   representative : the first sub-order in the group (used to render the main card header)
   *   subOrders      : all sub-orders belonging to this orderNumber (including the representative)
   */
  const groupedOrders = (() => {
    const map = new Map();
    filteredOrders.forEach(o => {
      if (!map.has(o.orderNumber)) {
        map.set(o.orderNumber, { orderNumber: o.orderNumber, representative: o, subOrders: [] });
      }
      map.get(o.orderNumber).subOrders.push(o);
    });
    return Array.from(map.values());
  })();

  const toggleOrderExpand = (orderNumber) =>
    setExpandedOrders(prev => ({ ...prev, [orderNumber]: !prev[orderNumber] }));
  let itemsInOrder=[], isEntireOrderCancelled=false, hasDeliveredItem=false;
  if(selectedOrder){
    itemsInOrder=orders.filter(o=>o.id===selectedOrder.id);
    isEntireOrderCancelled=itemsInOrder.every(i=>i.status==="cancelled");
    hasDeliveredItem=itemsInOrder.some(i=>(i.status||"").toLowerCase()==="delivered");
  }
  const handleBack=()=>setSelectedOrder(null);
  const handleRatingClick=(v)=>setRating(v);
  const removeImage=(i)=>setReviewImages(reviewImages.filter((_,idx)=>idx!==i));
  const handleImageUpload=(e)=>{
    const files=Array.from(e.target.files||[]);
    if(reviewImages.length+files.length>2){alert("Max 2 images"); e.target.value=""; return;}
    for(const f of files){
      const err=validateImageFile(f,{types:["image/jpeg","image/png","image/webp"]});
      if(err){alert(err); e.target.value=""; return;}
    }
    setReviewImages(p=>[...p,...files]);
  };
  const loadOrderItemDetails=async(items)=>{
    try{
      const { unwrapApiResponse } = await import("../utils/apiResponse");
      const rs=await Promise.all(items.map(i=>api.get(`${BASE_URL}/mpmart/fetchSHGProductDetailsValue/${i.productId}`)));
      setOrderItemDetails(rs.map(r=>{
        try { return unwrapApiResponse(r.data) ?? r.data; }
        catch { return r.data?.data ?? r.data; }
      }));
    }catch(e){console.error(e);}
  };

  const refreshOrders=async(userId)=>{
    const updated=await fetchUserOrders(userId);
    setOrders(mapOrdersToUi(updated));
  };

  const swalCancelHtml=(reasons)=>`<select id="reasonSelect" class="swal2-select"><option value="">Select Reason</option>${(reasons||[]).map(r=>`<option value="${escapeHtml(r.reasonId)}" data-isother="${escapeHtml(r.isOther)}">${escapeHtml(r.reasonText)}</option>`).join("")}</select><textarea id="otherReason" maxLength="250" class="swal2-textarea" placeholder="Enter other reason" style="display:none;"></textarea>`;
  const swalPreconfirm=()=>{ const sel=document.getElementById("reasonSelect"); const ta=document.getElementById("otherReason"); const rid=sel.value; const io=sel.options[sel.selectedIndex].dataset.isother==="true"; if(!rid){Swal.showValidationMessage("Please select reason");return false;} if(io&&!ta.value.trim()){Swal.showValidationMessage("Please enter other reason");return false;} if(io&&ta.value.trim().length<5){Swal.showValidationMessage("Reason must be at least 5 characters");return false;} if(io&&ta.value.length>250){Swal.showValidationMessage("Reason must not exceed 250 characters");return false;} return{reasonId:rid,otherReason:io?ta.value:null}; };
  const swalDidOpen=()=>{ const sel=document.getElementById("reasonSelect"); const ta=document.getElementById("otherReason"); sel.addEventListener("change",()=>{ta.style.display=sel.options[sel.selectedIndex].dataset.isother==="true"?"block":"none";}); };

  const handleFullOrderCancel=async(item)=>{
    const uid=user?.userId; if(!uid) return alert("User not logged in");
    const {value:fv}=await Swal.fire({title:"Cancel Entire Order",html:swalCancelHtml(cancellationReasons),showCancelButton:true,confirmButtonText:"Confirm",preConfirm:swalPreconfirm,didOpen:swalDidOpen});
    if(!fv) return;
    try{ await api.post(`${BASE_URL}/api/cancellation/full`,{orderId:item.id,cancelledBy:String(uid),reasonId:fv.reasonId,otherReason:fv.otherReason}); Swal.fire("Success","Order cancelled","success"); await refreshOrders(uid); setSelectedOrder(null); }catch(e){console.error(e);Swal.fire("Error","Cancellation failed","error");}
  };
  const handleCancelOrderItem=async(item)=>{
    const uid=user?.userId; if(!uid) return alert("User not logged in");
    const {value:fv}=await Swal.fire({title:"Cancel Item",html:swalCancelHtml(cancellationReasons),showCancelButton:true,confirmButtonText:"Confirm",preConfirm:swalPreconfirm,didOpen:swalDidOpen});
    if(!fv) return;
    try{ await api.post(`${BASE_URL}/api/cancellation/partial`,{orderId:item.id,cancelledBy:String(uid),items:[{orderItemId:item.itemId,qty:item.quantity,inventoryId:item.inventoryId,reasonId:fv.reasonId,otherReason:fv.otherReason}]}); Swal.fire("Success","Item cancelled","success"); await refreshOrders(uid); setSelectedOrder(null); }catch(e){console.error(e);Swal.fire("Error","Cancellation failed","error");}
  };
  const handleReturnRequest=async(item)=>{
    const uid=user?.userId; if(!uid) return alert("User not logged in");
    const {value:fv}=await Swal.fire({title:"Return Item",html:swalCancelHtml(returnReasons),showCancelButton:true,confirmButtonText:"Submit",preConfirm:swalPreconfirm,didOpen:swalDidOpen});
    if(!fv) return;
    // TODO(#17): Return service is not live in the system yet — reason select
    // ke baad submit par koi API call nahi, sirf not-available message.
    // try{ await api.post(`${BASE_URL}/api/returns/request`,{orderId:item.id,orderItemId:item.itemId,returnedBy:String(uid),reasonId:fv.reasonId,otherReason:fv.otherReason}); Swal.fire("Success","Return request submitted","success"); }catch(e){console.error(e);Swal.fire("success");}
    Swal.fire({title:"Not Available",text:"Return service is currently not available",icon:"info",confirmButtonColor:"#ff4081"});
  };
  const handleRequestRefund=async(oi)=>{
    // TODO(#17): Refund service not live — modal khulne par bhi reference-id
    // wali API call band (submit to waise bhi API nahi bhejta).
    // let refId=0;
    // if(oi.status==="cancelled"){try{const id=await fetchItemCancellationId(oi.id,oi.itemId);if(id)refId=id;}catch(e){console.error(e);}}
    setRefundForm({orderId:oi.id,referenceId:0,refundSource:"cancel",refundMethod:"source_payment",refundAmount:oi.total,transactionReference:""});
    setShowRefundModal(true);
  };
  const submitRefund=async()=>{
    // TODO(#17): Refund service is not live in the system yet — submit par
    // koi API call nahi, sirf not-available message.
    // try{
    //   const r=await api.post(`${BASE_URL}/api/refunds/initiate`,refundForm);
    //   if(r.data.status==false&&r.data.message==="Refund already initiated for this order"){alert("Refund already submitted");return;}
    //   const ok=await Swal.fire({title:"Confirm",text:"Submit this refund?",icon:"question",showCancelButton:true,confirmButtonText:"Yes",cancelButtonText:"Cancel",confirmButtonColor:"#ff4081",cancelButtonColor:"#7f7e7e"});
    //   if(!ok.isConfirmed) return;
    //   alert("Refund request submitted!"); setShowRefundModal(false); await refreshOrders(user.userId);
    // }catch(e){console.error(e);alert("Refund failed.");}
    setShowRefundModal(false);
    Swal.fire({title:"Not Available",text:"Refund service is currently not available",icon:"info",confirmButtonColor:"#ff4081"});
  };
  const submitReview=async()=>{
    if(!rating||!review.trim()){alert("Please add rating and review");return;}
    if(!Number.isInteger(rating)||rating<1||rating>5){alert("Rating must be between 1 and 5");return;}
    if(review.trim().length<10){alert("Review must be at least 10 characters");return;}
    if(review.trim().length>500){alert("Review must not exceed 500 characters");return;}
    if(reviewImages.length>2){alert("Max 2 images");return;}
    if(reviewImages.some(f=>!["image/jpeg","image/png","image/webp"].includes(f.type))){alert("Only JPG, PNG or WEBP images are allowed");return;}
    if(reviewImages.some(f=>f.size>2*1024*1024)){alert("Each image must be smaller than 2 MB");return;}
    const ok=await Swal.fire({title:"Confirm",text:"Submit this review?",icon:"question",showCancelButton:true,confirmButtonText:"Yes",confirmButtonColor:"#ff4081",cancelButtonColor:"#7f7e7e"});
    if(!ok.isConfirmed) return;
    const fd=new FormData(); fd.append("orderItemId",selectedOrder.itemId); fd.append("rating",rating); fd.append("description",review); reviewImages.forEach(img=>fd.append("images",img));
    try{
      const r=await api.post(`${BASE_URL}/feedback/submitFeedback`,fd,{headers:{"Content-Type":"multipart/form-data"}});
      const { normalizeMutationResponse }=await import("../utils/apiResponse");
      const result=normalizeMutationResponse(r.data);
      if(!result.ok){ alert(result.message||"Failed to submit feedback"); return; }
      alert(result.message||"Feedback submitted!");
      setRating(0);setReview("");setReviewImages([]);
      setExistingFeedback({rating,description:review,images1:[]});
    }catch(e){console.error(e);alert("Failed to submit feedback");}
  };

  /* ══════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════ */
  return (
    <div className="oh-page">
      {invoiceOrder ? (
        <InvoiceView order={invoiceOrder} onBack={()=>setInvoiceOrder(null)} />
      ) : !selectedOrder ? (
        /* ─── LIST VIEW ─── */
        <div className="oh-layout">
          {/* Sidebar */}
          <aside className={`oh-sidebar${showMobileFilter?" oh-sidebar--open":""}`}>
            <div className="oh-sidebar-header">
              <span className="oh-sidebar-title"><FaFilter size={13}/> Filters</span>
              <button className="oh-sidebar-close" onClick={()=>setShowMobileFilter(false)}><FaTimes size={14}/></button>
            </div>
            <div className="oh-filter-section">
              <p className="oh-filter-label">Order Status</p>
              {["On the way","delivered","cancelled"].map(s=>(
                <label key={s} className="oh-filter-radio">
                  <input type="radio" name="status" checked={statusFilter===s} onChange={()=>{setStatusFilter(s);setShowMobileFilter(false);}}/>
                  <span className="oh-radio-mark"/>{s.charAt(0).toUpperCase()+s.slice(1)}
                </label>
              ))}
            </div>
            <div className="oh-filter-section">
              <p className="oh-filter-label">Order Year</p>
              {["2026","2025","2024"].map(y=>(
                <label key={y} className="oh-filter-radio">
                  <input type="radio" name="year" checked={yearFilter===y} onChange={()=>{setYearFilter(y);setShowMobileFilter(false);}}/>
                  <span className="oh-radio-mark"/>{y}
                </label>
              ))}
            </div>
            <button className="oh-clear-btn" onClick={()=>{setStatusFilter("");setYearFilter("");setSearch("");}}>Clear Filters</button>
          </aside>

          {/* Main */}
          <main className="oh-main">
            <div className="oh-page-header">
              <div>
                <h1 className="oh-page-title"><FaShoppingBag className="me-2"/>{t("ui.myOrders")}</h1>
                <p className="oh-page-sub">{groupedOrders.length} order{groupedOrders.length!==1?"s":""} found</p>
              </div>
              <button className="oh-mobile-filter-btn" onClick={()=>setShowMobileFilter(true)}>
                <FaFilter size={13}/> Filters {(statusFilter||yearFilter)&&<span className="oh-filter-dot"/>}
              </button>
            </div>
            <div className="oh-search-bar">
              <FaSearch className="oh-search-icon"/>
              <input type="text" className="oh-search-input" placeholder="Search by product name..." value={search} onChange={e=>setSearch(e.target.value)}/>
              {search&&<button className="oh-search-clear" onClick={()=>setSearch("")}><FaTimes size={12}/></button>}
            </div>
            {(statusFilter||yearFilter)&&(
              <div className="oh-active-chips">
                {statusFilter&&<span className="oh-chip">{statusFilter}<button onClick={()=>setStatusFilter("")}><FaTimes size={10}/></button></span>}
                {yearFilter&&<span className="oh-chip">{yearFilter}<button onClick={()=>setYearFilter("")}><FaTimes size={10}/></button></span>}
              </div>
            )}
            {groupedOrders.length===0 ? (
              <div className="oh-empty"><FaBoxOpen size={48} className="oh-empty-icon"/><h5>{t("ui.noOrders")}</h5><p>{t("ui.noOrdersHint")}</p></div>
            ) : (
              <div className="oh-order-list">
                {groupedOrders.map(({ orderNumber, representative: rep, subOrders }) => {
                  const isExpanded = !!expandedOrders[orderNumber];
                  const hasMultiple = subOrders.length > 1;

                  /* Derive an aggregate status for the main card header:
                     if all sub-orders share the same status, show it; otherwise show "Multiple" */
                  const uniqueStatuses = [...new Set(subOrders.map(o => o.status))];
                  const headerStatus = uniqueStatuses.length === 1 ? uniqueStatuses[0] : null;

                  return (
                    <div key={orderNumber} className="oh-group-card">
                      {/* ── Main order header row ── */}
                      <div
                        className={`oh-group-header${hasMultiple ? " oh-group-header--clickable" : ""}`}
                        onClick={() => hasMultiple && toggleOrderExpand(orderNumber)}
                        role={hasMultiple ? "button" : undefined}
                        tabIndex={hasMultiple ? 0 : undefined}
                        onKeyDown={e => hasMultiple && e.key === "Enter" && toggleOrderExpand(orderNumber)}
                        aria-expanded={hasMultiple ? isExpanded : undefined}
                      >
                        <div className="oh-order-img-wrap">
                          <img
                            src={rep.image}
                            alt={rep.productName}
                            onError={e => { e.target.src = `${IMAGE_URL}/images/AAJEEVIKALOGO.png`; }}
                          />
                        </div>

                        <div className="oh-order-info">
                          <h6 className="oh-order-name">
                            {hasMultiple ? `${subOrders.length} items` : rep.productName}
                          </h6>
                          <p className="oh-order-num">
                            <span className="oh-order-num-label">Order #</span>{orderNumber}
                          </p>
                          <p className="oh-order-date">
                            🗓 {new Date(rep.date).toLocaleDateString("en-GB", { day:"2-digit", month:"short", year:"numeric" })}
                          </p>
                          {hasMultiple && (
                            <p className="oh-group-item-count">
                              {subOrders.length} item{subOrders.length !== 1 ? "s" : ""}
                            </p>
                          )}
                        </div>

                        <div className="oh-order-right">
                          {headerStatus
                            ? <StatusBadge status={headerStatus} />
                            : (
                              <span className="oh-multi-status-badge">
                                {uniqueStatuses.length} Statuses
                              </span>
                            )
                          }
                          {!hasMultiple && (
                            <button
                              className="oh-view-btn"
                              onClick={e => { e.stopPropagation(); setSelectedOrder(rep); }}
                            >
                              {t("ui.viewDetails")} →
                            </button>
                          )}
                          {/* <button
                          
                        onClick={handleProceedToCheckout}
                          
                          >
                            GO TO RETRY PAYMENT 
                          </button> */}

                          {rep.status === "payment_failed" && ( <button className="oh-action-btn oh-action-btn--checkout" onClick={(e) => { e.stopPropagation(); handleRetryToPayment(rep); }} > Retry To Payment </button> )}
                          {hasMultiple && (
                            <button
                              className={`oh-expand-btn${isExpanded ? " oh-expand-btn--open" : ""}`}
                              onClick={e => { e.stopPropagation(); toggleOrderExpand(orderNumber); }}
                              aria-label={isExpanded ? "Collapse sub-orders" : "Expand sub-orders"}
                            >
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* ── Sub-orders (expand/collapse) ── */}
                      {hasMultiple && (
                        <div className={`oh-suborders-wrap${isExpanded ? " oh-suborders-wrap--open" : ""}`}>
                          <div className="oh-suborders-list">
                            {subOrders.map((order, idx) => (
                              <div
                                key={order.uniqueKey}
                                className="oh-suborder-row"
                                onClick={() => setSelectedOrder(order)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={e => e.key === "Enter" && setSelectedOrder(order)}
                              >
                                <span className="oh-suborder-index">{idx + 1}</span>
                                <div className="oh-suborder-img">
                                  <img
                                    src={order.image}
                                    alt={order.productName}
                                    onError={e => { e.target.src = `${IMAGE_URL}/images/AAJEEVIKALOGO.png`; }}
                                  />
                                </div>
                                <div className="oh-suborder-info">
                                  <span className="oh-suborder-name">{order.productName}</span>
                                  <span className="oh-suborder-qty">Qty: {order.quantity}</span>
                                </div>
                                <div className="oh-suborder-right">
                                  <StatusBadge status={order.status} />
                                  <button
                                    className="oh-view-btn"
                                    onClick={e => { e.stopPropagation(); setSelectedOrder(order); }}
                                  >
                                    {t("ui.viewDetails")} →
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      ) : (

        /* ─── DETAIL VIEW ─── */
        <div className="oh-detail-page">
          <div className="oh-detail-topbar">
            <button className="oh-back-btn" onClick={handleBack}>← {t("ui.backToOrders")}</button>
            <div className="oh-detail-breadcrumb">
              <span>{t("ui.myOrders")}</span><span className="oh-bc-sep">›</span>
              <span className="oh-bc-current">{selectedOrder.orderNumber}</span>
            </div>
          </div>

          <div className="oh-detail-hero">
            <div className="oh-detail-hero-inner">
              <div className="oh-detail-hero-img">
                <img src={selectedOrder.image} alt={selectedOrder.productName} onError={e=>{e.target.src=`${IMAGE_URL}/images/AAJEEVIKALOGO.png`;}}/>
              </div>
              <div className="oh-detail-hero-info">
                <h2 className="oh-detail-product-name">{selectedOrder.productName}</h2>
                <p className="oh-detail-order-num">Order # {selectedOrder.orderNumber}</p>
                <div className="oh-detail-meta-row">
                  <StatusBadge status={selectedOrder.status}/>
                  <span className="oh-detail-date">🗓 {new Date(selectedOrder.date).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})}</span>
                </div>
                <div className="oh-detail-qty-pill">Qty: <strong>{selectedOrder.quantity}</strong></div>
              </div>
            </div>
          </div>

          <div className="oh-detail-body">
            {/* Left */}
            <div className="oh-detail-left">

              {orderItemDetails.length>0&&(
                <div className="oh-detail-card">
                  <h6 className="oh-card-title">Product Details</h6>
                  {orderItemDetails.map((item,idx)=>(
                    <div key={idx} className="oh-product-detail-row">
                      <p className="oh-product-detail-name">{item.productName}</p>
                      <div className="oh-product-detail-meta"><span className="oh-detail-tag">{item.categoryName}</span></div>
                      {item.metaDescription&&<p className="oh-product-detail-desc">{item.metaDescription}</p>}
                    </div>
                  ))}
                </div>
              )}
              <div className="oh-detail-card oh-actions-card">
                <h6 className="oh-card-title">Actions</h6>
                <div className="oh-action-btns">
                  {selectedOrder.status!=="cancelled"&&selectedOrder.status!=="payment_failed"&&selectedOrder.status!=="delivered"&&selectedOrder.status!=="pending"&&itemCount>1&&(
                    <button className="oh-action-btn oh-action-btn--danger" onClick={()=>handleCancelOrderItem(selectedOrder)}>{t("ui.cancelItem")}</button>
                  )}
                  {!isEntireOrderCancelled&&!hasDeliveredItem&&selectedOrder.status!=="cancelled"&&selectedOrder.status!=="payment_failed"&&selectedOrder.status!=="pending"&&(
                    <button className="oh-action-btn oh-action-btn--outline-danger" onClick={()=>handleFullOrderCancel(selectedOrder)}>{t("ui.cancelOrder")}</button>
                  )}

                  <button
                    className="oh-action-btn oh-action-btn--bank"
                    onClick={() => {setShowBankModal(true);
                      loadBankDetails();
                     loadWcdBanks();}

                    }
                  >
                    🏦 Bank Details For return item
                  </button>

                  {selectedOrder.status==="delivered"&&(
                    <button className="oh-action-btn oh-action-btn--warning" onClick={()=>handleReturnRequest(selectedOrder)}>{t("ui.returnItem")}</button>
                  )}
                  <button className="oh-action-btn oh-action-btn--outline-dark" onClick={() => navigate("/contactus")}>💬 {t("ui.chatSupport")}</button>
                </div>
              </div>
            </div>

            {/* ── Right column ── */}
            <div className="oh-detail-right">

              {/* Delivery */}
              <div className="oh-detail-card">
                <h6 className="oh-card-title">Delivery Details</h6>
                <div className="oh-delivery-row">
                  <span className="oh-delivery-icon"><FaHome /></span>
                  <span className="oh-delivery-text">{shippingAddress || "Address not available"}</span>
                </div>
                <div className="oh-delivery-row">
                  <span className="oh-delivery-icon"><FaUserAlt /></span>
                  <span className="oh-delivery-text">
                    {customerDetails
                      ? `${customerDetails.firstName} ${customerDetails.lastName} — ${customerDetails.mobile}`
                      : "Customer info not available"}
                  </span>
                </div>
              </div>

              {/* Price */}
              <div className="oh-detail-card">
                <h6 className="oh-card-title">Price Details</h6>
                {(()=>{
                  const qty = Number(selectedOrder.quantity)||0;
                  const total = Number(selectedOrder.sellingPrice)||0;
                  const fees = Number(selectedOrder.totalFees)||0;
                  const perItem = qty>0?(total/qty).toFixed(2):0;
                  return (
                    <div className="oh-price-table">
                      <div className="oh-price-row"><span>Quantity</span><span className="oh-price-val">{qty}</span></div>
                      <div className="oh-price-row"><span>Price (per item)</span><span className="oh-price-val">₹ {perItem}</span></div>
                      <div className="oh-price-row"><span>Total Fees</span><span className="oh-price-val">₹ {fees.toFixed(2)}</span></div>
                      <div className="oh-price-divider"/>
                      <div className="oh-price-row oh-price-row--total"><span>Total Amount</span><span>₹ {total.toFixed(2)}</span></div>
                    </div>
                  );
                })()}
                <div className="oh-payment-section">
                  <p className="oh-payment-label">Payment Method</p>
                  <span className="oh-payment-badge">{selectedOrder.payment}</span>
                </div>
                {selectedOrder.status!=="payment_failed"&&selectedOrder.status!=="pending"&&(
                  <button className="oh-invoice-btn" onClick={()=>setInvoiceOrder(selectedOrder)}>
                    <FaFileInvoice className="me-2"/> {t("ui.downloadInvoice")}
                  </button>
                )}
                {String(selectedOrder.status||"").toLowerCase()==="cancelled"&&selectedOrder.payment==="Online Payment"&&(
                  <button className="oh-refund-btn" onClick={()=>handleRequestRefund(selectedOrder)}>Request Refund</button>
                )}
              </div>

              {/* Review */}
              {String(selectedOrder.status||"").toLowerCase()==="delivered"&&(
                <div className="oh-detail-card">
                  <h6 className="oh-card-title">Rate &amp; Review</h6>
                  {loadingFeedback ? (
                    <p className="oh-loading-text">Loading feedback...</p>
                  ) : existingFeedback ? (
                    <div className="oh-review-display">
                      <div className="oh-stars-row">
                        {[1,2,3,4,5].map(s=>(
                          <span key={s} className={`oh-star${s<=existingFeedback.rating?" oh-star--filled":""}`}>★</span>
                        ))}
                      </div>
                      <p className="oh-review-text">{existingFeedback.description}</p>
                      <div className="oh-review-imgs">
                        {existingFeedback.images1?.map((img,i)=>(
                          <img key={i} src={`${BASE_URL}/${img}`} alt="feedback" className="oh-review-img"/>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="oh-review-form">
                      <div className="oh-stars-row">
                        {[1,2,3,4,5].map(s=>(
                          <span key={s} className={`oh-star oh-star--clickable${s<=rating?" oh-star--filled":""}`}
                            onClick={()=>handleRatingClick(s)}>★</span>
                        ))}
                      </div>
                      <textarea className="oh-review-textarea" rows={3} placeholder="Write your review..."
                        value={review} onChange={e=>setReview(e.target.value)}/>
                      <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" onChange={handleImageUpload} className="oh-review-file"/>
                      <small className="oh-review-hint">Max 2 images</small>
                      <div className="oh-review-preview">
                        {reviewImages.map((img,index)=>(
                          <div key={index} className="oh-review-preview-wrap">
                            <img src={URL.createObjectURL(img)} alt="review" className="oh-review-preview-img"/>
                            <button className="oh-review-remove" onClick={()=>removeImage(index)}>✕</button>
                          </div>
                        ))}
                      </div>
                      <button className="oh-submit-review-btn" onClick={submitReview}>Submit Review</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BANK MODEL  */}
      {/* ── Bank Details Modal ── */}
      {showBankModal && (
        <div
          className="oh-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowBankModal(false);
            }
          }}
        >
          <div className="oh-modal oh-bank-modal">

            {/* Header */}
            <div className="oh-modal-header">
              <h5 className="oh-modal-title">
                Bank Details
              </h5>

              <button
                className="oh-modal-close"
                onClick={() => setShowBankModal(false)}
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="oh-modal-body">

              {/* Existing Bank Accounts */}
              <div className="oh-bank-section">

                <div className="oh-bank-section-header">
                  <h6>Saved Bank Accounts</h6>

                  <button
                    type="button"
                    className="oh-add-bank-btn"
                    onClick={() => setShowAddBankForm(true)}
                  >
                    + Add Bank Account
                  </button>
                </div>

                {/* Dummy account for UI only */}

                {loadingBankDetails ? (
                  <div className="oh-bank-loading">
                    Loading bank accounts...
                  </div>
                ) : bankDetails.length === 0 ? (
                  <div className="oh-bank-empty">
                    <FaUniversity size={28} />
                    <p>No bank account added yet.</p>
                  </div>
                ) : (
                  <div className="oh-bank-list">
                    {bankDetails.map((bank) => (
                      <div key={bank.id} className="oh-bank-card">

                        <div className="oh-bank-icon">
                          🏦
                        </div>

                        <div className="oh-bank-info">
                          <h6>{bank.bankName}</h6>

                          <p>
                            Account: **** **** {String(bank.accountNo || "").slice(-4)}
                          </p>

                          <p>
                            IFSC: {bank.ifscCode}
                          </p>

                          <p>
                            Branch: {bank.branchName}
                          </p>
                        </div>


                        {bank.isDefault ? (
                          <div className="oh-bank-default">
                            <span>✓ Default</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="oh-bank-set-default-btn"
                            onClick={() => handleSetDefaultBank(bank.id)}
                            disabled={settingDefaultBank}
                          >
                            {settingDefaultBank ? "Updating..." : "Set Default"}
                          </button>
                        )}

                      </div>
                    ))}
                  </div>
                )}

              </div>

              {/* Add Bank Form */}
              {showAddBankForm && (
              <div className="oh-bank-add-form">

                <h6>Add Bank Account</h6>

                <div className="oh-bank-grid">
                  <div>
                    <label>Bank Name</label>

                    <select
                      name="bankName"
                      value={bankForm.bankName}
                      onChange={handleBankFormChange}
                      disabled={savingBankDetails || loadingWcdBanks}
                    >
                      <option value="">
                        {loadingWcdBanks
                          ? "Loading banks..."
                          : "Select bank name"}
                      </option>

                      {wcdBanks.map((bank, index) => (
                        <option key={index} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>IFSC Code</label>

                    <input
                      type="text"
                      name="ifscCode"
                      value={bankForm.ifscCode}
                      onChange={(e) => {
                        const value = e.target.value.toUpperCase();

                        setBankForm((prev) => ({
                          ...prev,
                          ifscCode: value,
                          branchName: ""
                        }));

                        setBranchList([]);

                        if (value.length === 11) {
                          loadBranchesByIfsc(value);
                        }
                      }}
                      placeholder="Enter IFSC code"
                      maxLength={11}
                      style={{ textTransform: "uppercase" }}
                      disabled={savingBankDetails}
                    />
                  </div>

                  <div>
                    <label>Branch Name </label>
                
                     <select
                        name="branchName"
                        value={bankForm.branchName}
                        onChange={handleBankFormChange}
                        disabled={
                          savingBankDetails ||
                          loadingBranches ||
                          branchList.length === 0
                        }
                      >
                        <option value="">
                          {loadingBranches
                            ? "Loading branches..."
                            : branchList.length === 0
                            ? "Enter valid IFSC code first"
                            : "Select branch name"}
                        </option>

                        {branchList.map((branch, index) => (
                          <option key={index} value={branch}>
                            {branch}
                          </option>
                        ))}
                      </select>

                  </div>

                  <div>
                    <label>Account Number</label>
                    <input
                      type="text"
                      name="accountNo"
                      value={bankForm.accountNo}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, "");

                        setBankForm((prev) => ({
                          ...prev,
                          accountNo: value
                        }));
                      }}
                      placeholder="Enter account number"
                      inputMode="numeric"
                      maxLength={18}
                      disabled={savingBankDetails}
                    />

                    {bankForm.accountNo && bankForm.accountNo.length < 9 && (
                      <small className="oh-bank-error">
                        Account number must be at least 9 digits.
                      </small>
                    )}
                  </div>

                  <div>
                    <label>Confirm Account Number</label>
                    <input
                      type="text"
                      name="confirmAccountNo"
                      value={bankForm.confirmAccountNo}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, "");

                        setBankForm((prev) => ({
                          ...prev,
                          confirmAccountNo: value
                        }));
                      }}
                      placeholder="Confirm account number"
                      inputMode="numeric"
                      maxLength={18}
                      disabled={savingBankDetails}
                    />

                    {bankForm.confirmAccountNo &&
                      bankForm.accountNo !== bankForm.confirmAccountNo && (
                        <small className="oh-bank-error">
                          Account numbers do not match.
                        </small>
                      )}

                    {bankForm.confirmAccountNo &&
                      bankForm.accountNo === bankForm.confirmAccountNo && (
                        <small className="oh-bank-success">
                          ✓ Account numbers match.
                        </small>
                      )}
                  </div>

                </div>

                <label className="oh-bank-checkbox">
                  {/* <input type="checkbox" /> */}
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={bankForm.isDefault}
                    onChange={handleBankFormChange}
                    disabled={savingBankDetails}
                  />
                  Set this account as default
                </label>

                  <button
                    type="button"
                    className="oh-bank-form-cancel-btn"
                    onClick={() => setShowAddBankForm(false)}
                    disabled={savingBankDetails}
                  >
                    Cancel
                  </button>
                <button
                  type="button"
                  className="oh-bank-save-btn"
                  onClick={handleSaveBankDetails}
                  disabled={savingBankDetails}
                >
                  {savingBankDetails ? "Saving..." : "Add Bank Account"}
                </button>

              </div>

            )}

            </div>
                

            {/* Footer */}
            <div className="oh-modal-footer">
              <button
                className="oh-modal-btn oh-modal-btn--cancel"
                onClick={() => setShowBankModal(false)}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ── Refund Modal ── */}
      {showRefundModal&&(
        <div className="oh-modal-backdrop">
          <div className="oh-modal">
            <div className="oh-modal-header">
              <h5 className="oh-modal-title">Request Refund</h5>
              <button className="oh-modal-close" onClick={()=>setShowRefundModal(false)}>✕</button>
            </div>
            <div className="oh-modal-body">
              <label className="oh-modal-label">Refund Method</label>
              <select className="oh-modal-select" value={refundForm.refundMethod}
                onChange={e=>setRefundForm({...refundForm,refundMethod:e.target.value})}>
                <option value="source_payment">Original Payment Source</option>
                <option value="bank">Bank Transfer</option>
              </select>
              <label className="oh-modal-label">Refund Amount</label>
              <input type="number" disabled className="oh-modal-input" value={refundForm.refundAmount}
                onChange={e=>setRefundForm({...refundForm,refundAmount:e.target.value})}/>
              <label className="oh-modal-label">Transaction Reference (Optional)</label>
              <input type="text" className="oh-modal-input" value={refundForm.transactionReference}
                onChange={e=>setRefundForm({...refundForm,transactionReference:e.target.value})}/>
            </div>
            <div className="oh-modal-footer">
              <button className="oh-modal-btn oh-modal-btn--cancel" onClick={()=>setShowRefundModal(false)}>Close</button>
              <button className="oh-modal-btn oh-modal-btn--submit" onClick={submitRefund}>Submit</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Scoped Styles ── */}
      <style>{`
        .oh-page { min-height:80vh; background:#fdf4f8; font-family:"Segoe UI",sans-serif; padding:28px 20px 48px; box-sizing:border-box; }

        /* Layout */
        .oh-layout { display:grid; grid-template-columns:256px 1fr; gap:24px; max-width:1160px; margin:0 auto; }

        /* Sidebar */
        .oh-sidebar { background:#fff; border-radius:16px; padding:22px; box-shadow:0 2px 12px rgba(0,0,0,0.07); border:1px solid #f3e0ea; height:fit-content; position:sticky; top:50px; }
        .oh-sidebar-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; }
        .oh-sidebar-title { font-size:15px; font-weight:700; color:#e91e63; display:flex; align-items:center; gap:7px; }
        .oh-sidebar-close { background:none; border:none; cursor:pointer; color:#999; display:none; padding:0; }
        .oh-filter-section { margin-bottom:20px; }
        .oh-filter-label { font-size:11px; font-weight:700; color:#bbb; text-transform:uppercase; letter-spacing:0.8px; margin:0 0 10px; }
        .oh-filter-radio { display:flex; align-items:center; gap:9px; font-size:13.5px; color:#444; margin-bottom:9px; cursor:pointer; user-select:none; }
        .oh-filter-radio input { display:none; }
        .oh-radio-mark { width:16px; height:16px; border-radius:50%; border:2px solid #f8c1d9; flex-shrink:0; transition:all 0.2s; }
        .oh-filter-radio input:checked ~ .oh-radio-mark { border-color:#e91e63; background:#e91e63; box-shadow:0 0 0 3px rgba(233,30,99,0.12); }
        .oh-clear-btn { width:100%; background:none; border:1.5px solid #f8c1d9; border-radius:50px; color:#e91e63; font-size:13px; font-weight:600; padding:9px; cursor:pointer; transition:all 0.2s; margin-top:4px; }
        .oh-clear-btn:hover { background:#fdf4f8; }

        /* Main */
        .oh-main { min-width:0; }
        .oh-page-header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:20px; }
        .oh-page-title { font-size:22px; font-weight:800; color:#1a1a1a; margin:0 0 4px; display:flex; align-items:center; gap:8px; }
        .oh-page-sub { font-size:13px; color:#aaa; margin:0; }
        .oh-mobile-filter-btn { display:none; align-items:center; gap:6px; background:#fff; border:1.5px solid #f8c1d9; color:#e91e63; font-size:13px; font-weight:600; padding:8px 16px; border-radius:50px; cursor:pointer; position:relative; }
        .oh-filter-dot { width:8px; height:8px; background:#e91e63; border-radius:50%; position:absolute; top:6px; right:6px; }

        /* Search */
        .oh-search-bar { display:flex; align-items:center; gap:10px; background:#fff; border:1.5px solid #f8c1d9; border-radius:50px; padding:10px 18px; margin-bottom:16px; transition:border-color 0.2s,box-shadow 0.2s; }
        .oh-search-bar:focus-within { border-color:#e91e63; box-shadow:0 0 0 3px rgba(233,30,99,0.1); }
        .oh-search-icon { color:#e91e63; flex-shrink:0; }
        .oh-search-input { flex:1; border:none; outline:none; font-size:14px; color:#333; background:transparent; }
        .oh-search-input::placeholder { color:#bbb; }
        .oh-search-clear { background:none; border:none; cursor:pointer; color:#bbb; padding:2px; line-height:1; }

        /* Chips */
        .oh-active-chips { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
        .oh-chip { display:inline-flex; align-items:center; gap:6px; background:#fdf4f8; border:1px solid #f8c1d9; color:#e91e63; border-radius:20px; padding:4px 12px; font-size:12px; font-weight:600; }
        .oh-chip button { background:none; border:none; cursor:pointer; color:#e91e63; padding:0; line-height:1; }

        /* Empty */
        .oh-empty { text-align:center; padding:60px 20px; }
        .oh-empty-icon { color:#f8c1d9; margin-bottom:16px; }
        .oh-empty h5 { color:#555; margin-bottom:6px; }
        .oh-empty p { color:#aaa; font-size:13px; margin:0; }

        /* Order card list */
        .oh-order-list { display:flex; flex-direction:column; gap:14px; }
        .oh-order-card { display:flex; align-items:center; gap:16px; background:#fff; border-radius:16px; padding:16px 20px; box-shadow:0 2px 10px rgba(0,0,0,0.06); border:1px solid #f3e0ea; cursor:pointer; transition:transform 0.2s,box-shadow 0.2s; outline:none; text-align:left; }
        .oh-order-card:hover { transform:translateY(-3px); box-shadow:0 8px 28px rgba(233,30,99,0.14); border-color:#f8c1d9; }
        .oh-order-card:focus-visible { box-shadow:0 0 0 3px rgba(233,30,99,0.35); }
        .oh-order-img-wrap { width:72px; height:72px; border-radius:12px; overflow:hidden; flex-shrink:0; background:#f5e9f0; }
        .oh-order-img-wrap img { width:100%; height:100%; object-fit:cover; }
        .oh-order-info { flex:1; min-width:0; }
        .oh-order-name { font-size:14.5px; font-weight:700; color:#1a1a1a; margin:0 0 5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .oh-order-num { font-size:12px; color:#999; margin:0 0 4px; }
        .oh-order-num-label { font-weight:600; color:#ccc; margin-right:3px; }
        .oh-order-date { font-size:12px; color:#aaa; margin:0; }
        .oh-order-right { display:flex; flex-direction:column; align-items:flex-end; gap:10px; flex-shrink:0; }
        .oh-view-btn { background:none; border:none; color:#e91e63; font-size:12.5px; font-weight:700; cursor:pointer; padding:0; white-space:nowrap; }
        .oh-view-btn:hover { text-decoration:underline; }

        /* ── Detail page ── */
        .oh-detail-page { max-width:1100px; margin:0 auto; }
        .oh-detail-topbar { display:flex; align-items:center; gap:18px; margin-bottom:22px; flex-wrap:wrap; }
        .oh-back-btn { display:inline-flex; align-items:center; gap:6px; background:#fff; border:1.5px solid #f8c1d9; color:#e91e63; font-size:13.5px; font-weight:600; padding:9px 20px; border-radius:50px; cursor:pointer; transition:all 0.2s; white-space:nowrap; }
        .oh-back-btn:hover { background:#fdf4f8; border-color:#e91e63; box-shadow:0 2px 10px rgba(233,30,99,0.15); }
        .oh-detail-breadcrumb { display:flex; align-items:center; gap:6px; font-size:13px; color:#aaa; }
        .oh-bc-sep { color:#ddd; }
        .oh-bc-current { color:#e91e63; font-weight:600; }

        /* Hero */
        .oh-detail-hero { background:linear-gradient(130deg,#e91e63 0%,#c2185b 55%,#ad1457 100%); border-radius:20px; padding:28px 32px; margin-bottom:24px; }
        .oh-detail-hero-inner { display:flex; align-items:center; gap:24px; }
        .oh-detail-hero-img { width:110px; height:110px; border-radius:14px; overflow:hidden; flex-shrink:0; background:#fff2; border:3px solid rgba(255,255,255,0.3); }
        .oh-detail-hero-img img { width:100%; height:100%; object-fit:cover; }
        .oh-detail-hero-info { flex:1; min-width:0; }
        .oh-detail-product-name { font-size:22px; font-weight:800; color:#fff; margin:0 0 6px; }
        .oh-detail-order-num { font-size:13px; color:rgba(255,255,255,0.7); margin:0 0 12px; }
        .oh-detail-meta-row { display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:10px; }
        .oh-detail-date { font-size:13px; color:rgba(255,255,255,0.8); }
        .oh-detail-qty-pill { display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,0.18); border:1px solid rgba(255,255,255,0.3); color:#fff; font-size:13px; padding:4px 14px; border-radius:20px; }

        /* Body grid */
        .oh-detail-body { display:grid; grid-template-columns:1fr 340px; gap:20px; }
        .oh-detail-left { display:flex; flex-direction:column; gap:18px; }
        .oh-detail-right { display:flex; flex-direction:column; gap:18px; }

        /* Card */
        .oh-detail-card { background:#fff; border-radius:16px; padding:22px; box-shadow:0 2px 12px rgba(0,0,0,0.07); border:1px solid #f3e0ea; }
        .oh-card-title { font-size:13px; font-weight:700; color:#e91e63; text-transform:uppercase; letter-spacing:0.8px; margin:0 0 16px; }



        /* Product detail */
        .oh-product-detail-row { padding-bottom:14px; border-bottom:1px solid #f9eaf2; }
        .oh-product-detail-row:last-child { border-bottom:none; padding-bottom:0; }
        .oh-product-detail-name { font-size:15px; font-weight:700; color:#1a1a1a; margin:0 0 8px; }
        .oh-product-detail-meta { margin-bottom:8px; }
        .oh-detail-tag { background:#fdf4f8; border:1px solid #f8c1d9; color:#e91e63; font-size:11px; font-weight:600; padding:3px 10px; border-radius:20px; }
        .oh-product-detail-desc { font-size:13px; color:#777; margin:0; line-height:1.6; }

        /* Actions */
        .oh-actions-card {}
        .oh-action-btns { display:flex; flex-direction:column; gap:10px; }
        .oh-action-btn { padding:10px 18px; border-radius:50px; font-size:13px; font-weight:600; cursor:pointer; transition:all 0.2s; border:none; text-align:center; }
        .oh-action-btn--danger { background:#fee2e2; color:#dc2626; border:1.5px solid #fecaca; }
        .oh-action-btn--danger:hover { background:#dc2626; color:#fff; }
        .oh-action-btn--outline-danger { background:#fff; color:#dc2626; border:1.5px solid #fecaca; }
        .oh-action-btn--outline-danger:hover { background:#fee2e2; }
        .oh-action-btn--warning { background:#fef3c7; color:#b45309; border:1.5px solid #fde68a; }
        .oh-action-btn--warning:hover { background:#b45309; color:#fff; }
        .oh-action-btn--outline-dark { background:#fff; color:#555; border:1.5px solid #e5e7eb; }
        .oh-action-btn--outline-dark:hover { background:#f3f4f6; }

        /* Delivery */
        .oh-delivery-row { display:flex; align-items:flex-start; gap:12px; margin-bottom:14px; }
        .oh-delivery-row:last-child { margin-bottom:0; }
        .oh-delivery-icon { width:32px; height:32px; background:#fdf4f8; border-radius:8px; display:flex; align-items:center; justify-content:center; color:#e91e63; flex-shrink:0; }
        .oh-delivery-text { font-size:13.5px; color:#555; line-height:1.5; padding-top:6px; }

        /* Price */
        .oh-price-table { margin-bottom:16px; }
        .oh-price-row { display:flex; justify-content:space-between; align-items:center; font-size:13.5px; color:#555; padding:7px 0; border-bottom:1px solid #fdf4f8; }
        .oh-price-row:last-child { border-bottom:none; }
        .oh-price-val { font-weight:600; color:#333; }
        .oh-price-divider { height:1px; background:#f3e0ea; margin:8px 0; }
        .oh-price-row--total { font-size:16px; font-weight:800; color:#e91e63; padding-top:10px; }
        .oh-payment-section { margin:14px 0; }
        .oh-payment-label { font-size:11px; font-weight:700; color:#bbb; text-transform:uppercase; letter-spacing:0.6px; margin:0 0 8px; }
        .oh-payment-badge { background:#fdf4f8; border:1px solid #f8c1d9; color:#e91e63; font-size:12.5px; font-weight:600; padding:5px 14px; border-radius:20px; display:inline-block; }
        .oh-invoice-btn { width:100%; background:#fff; border:1.5px solid #e5e7eb; color:#333; font-size:13px; font-weight:600; padding:10px; border-radius:50px; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; gap:6px; margin-top:10px; }
        .oh-invoice-btn:hover { background:#f3f4f6; border-color:#ccc; }
        .oh-refund-btn { width:100%; background:#fef3c7; border:1.5px solid #fde68a; color:#b45309; font-size:13px; font-weight:700; padding:10px; border-radius:50px; cursor:pointer; transition:all 0.2s; margin-top:10px; }
        .oh-refund-btn:hover { background:#b45309; color:#fff; border-color:#b45309; }

        /* Review */
        .oh-loading-text { font-size:13px; color:#aaa; }
        .oh-stars-row { display:flex; gap:4px; margin-bottom:12px; }
        .oh-star { font-size:26px; color:#e5e7eb; }
        .oh-star--filled { color:#f59e0b; }
        .oh-star--clickable { cursor:pointer; transition:color 0.15s; }
        .oh-star--clickable:hover { color:#f59e0b; }
        .oh-review-text { font-size:13.5px; color:#555; margin-bottom:10px; }
        .oh-review-imgs { display:flex; gap:10px; flex-wrap:wrap; }
        .oh-review-img { width:70px; height:70px; object-fit:cover; border-radius:8px; border:1px solid #f3e0ea; }
        .oh-review-form { display:flex; flex-direction:column; gap:10px; }
        .oh-review-textarea { width:100%; border:1.5px solid #f8c1d9; border-radius:12px; padding:10px 14px; font-size:13.5px; outline:none; resize:vertical; transition:border-color 0.2s; }
        .oh-review-textarea:focus { border-color:#e91e63; box-shadow:0 0 0 3px rgba(233,30,99,0.1); }
        .oh-review-file { font-size:12px; color:#aaa; }
        .oh-review-hint { font-size:11px; color:#bbb; }
        .oh-review-preview { display:flex; gap:10px; flex-wrap:wrap; }
        .oh-review-preview-wrap { position:relative; }
        .oh-review-preview-img { width:68px; height:68px; object-fit:cover; border-radius:8px; border:1px solid #f3e0ea; }
        .oh-review-remove { position:absolute; top:-6px; right:-6px; background:#dc2626; color:#fff; border:none; border-radius:50%; width:18px; height:18px; font-size:10px; cursor:pointer; display:flex; align-items:center; justify-content:center; padding:0; }
        .oh-submit-review-btn { background:linear-gradient(135deg,#e91e63,#c2185b); color:#fff; border:none; border-radius:50px; padding:10px 24px; font-size:13.5px; font-weight:700; cursor:pointer; transition:opacity 0.2s; align-self:flex-start; }
        .oh-submit-review-btn:hover { opacity:0.88; }

        /* Refund modal */
        .oh-modal-backdrop { position:fixed; inset:0; background:rgba(0,0,0,0.45); z-index:1050; display:flex; align-items:center; justify-content:center; padding:16px; }
        .oh-modal { background:#fff; border-radius:16px; width:100%; max-width:480px; box-shadow:0 20px 50px rgba(0,0,0,0.2); overflow:hidden; }
        .oh-modal-header { display:flex; align-items:center; justify-content:space-between; padding:18px 22px; border-bottom:1px solid #f3e0ea; }
        .oh-modal-title { font-size:16px; font-weight:700; color:#1a1a1a; margin:0; }
        .oh-modal-close { background:none; border:none; font-size:18px; cursor:pointer; color:#aaa; padding:0; line-height:1; }
        .oh-modal-close:hover { color:#333; }
        .oh-modal-body { padding:22px; display:flex; flex-direction:column; gap:14px; }
        .oh-modal-label { font-size:12px; font-weight:700; color:#aaa; text-transform:uppercase; letter-spacing:0.6px; margin:0 0 5px; display:block; }
        .oh-modal-select, .oh-modal-input { width:100%; border:1.5px solid #f8c1d9; border-radius:10px; padding:9px 14px; font-size:13.5px; outline:none; color:#333; background:#fff; transition:border-color 0.2s; }
        .oh-modal-select:focus, .oh-modal-input:focus { border-color:#e91e63; box-shadow:0 0 0 3px rgba(233,30,99,0.1); }
        .oh-modal-input:disabled { background:#f9f9f9; color:#aaa; }
        .oh-modal-footer { display:flex; justify-content:flex-end; gap:10px; padding:16px 22px; border-top:1px solid #f3e0ea; }
        .oh-modal-btn { padding:9px 22px; border-radius:50px; font-size:13px; font-weight:600; cursor:pointer; border:none; transition:all 0.2s; }
        .oh-modal-btn--cancel { background:#f3f4f6; color:#555; }
        .oh-modal-btn--cancel:hover { background:#e5e7eb; }
        .oh-modal-btn--submit { background:linear-gradient(135deg,#e91e63,#c2185b); color:#fff; }
        .oh-modal-btn--submit:hover { opacity:0.88; }

        /* ── Grouped order cards ── */
        .oh-group-card { background:#fff; border-radius:16px; box-shadow:0 2px 10px rgba(0,0,0,0.06); border:1px solid #f3e0ea; overflow:hidden; transition:box-shadow 0.2s,border-color 0.2s; }
        .oh-group-card:hover { box-shadow:0 8px 28px rgba(233,30,99,0.12); border-color:#f8c1d9; }

        /* Main header row */
        .oh-group-header { display:flex; align-items:center; gap:16px; padding:16px 20px; }
        .oh-group-header--clickable { cursor:pointer; user-select:none; }
        .oh-group-header--clickable:focus-visible { outline:none; box-shadow:0 0 0 3px rgba(233,30,99,0.3); }

        /* Item count hint */
        .oh-group-item-count { font-size:11.5px; color:#e91e63; font-weight:600; margin:3px 0 0; }

        /* Multi-status badge */
        .oh-multi-status-badge { display:inline-flex; align-items:center; gap:5px; background:#f3f4f6; color:#555; border:1px solid #e5e7eb; border-radius:20px; padding:4px 12px; font-size:12px; font-weight:700; white-space:nowrap; }

        /* Expand / collapse chevron button */
        .oh-expand-btn { display:inline-flex; align-items:center; justify-content:center; width:32px; height:32px; border-radius:50%; border:1.5px solid #f8c1d9; background:#fdf4f8; color:#e91e63; cursor:pointer; transition:transform 0.25s, background 0.2s, border-color 0.2s; flex-shrink:0; padding:0; }
        .oh-expand-btn:hover { background:#e91e63; color:#fff; border-color:#e91e63; }
        .oh-expand-btn--open { transform:rotate(180deg); background:#e91e63; color:#fff; border-color:#e91e63; }

        /* Sub-orders collapsible wrapper — CSS-only smooth expand */
        .oh-suborders-wrap { max-height:0; overflow:hidden; transition:max-height 0.35s ease; }
        .oh-suborders-wrap--open { max-height:2000px; }

        /* Sub-order list container */
        .oh-suborders-list { border-top:1px solid #f9eaf2; display:flex; flex-direction:column; gap:0; padding:0 20px 12px; }

        /* Individual sub-order row */
        .oh-suborder-row { display:flex; align-items:center; gap:14px; padding:12px 0; border-bottom:1px solid #fdf4f8; cursor:pointer; border-radius:0; transition:background 0.15s; outline:none; }
        .oh-suborder-row:last-child { border-bottom:none; }
        .oh-suborder-row:hover { background:#fdf4f8; margin:0 -20px; padding-left:20px; padding-right:20px; border-radius:10px; }
        .oh-suborder-row:focus-visible { box-shadow:0 0 0 2px rgba(233,30,99,0.3); border-radius:10px; }

        /* Sub-order index bubble */
        .oh-suborder-index { width:22px; height:22px; border-radius:50%; background:#fdf4f8; border:1px solid #f8c1d9; color:#e91e63; font-size:10px; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0; }

        /* Sub-order thumbnail */
        .oh-suborder-img { width:52px; height:52px; border-radius:10px; overflow:hidden; flex-shrink:0; background:#f5e9f0; }
        .oh-suborder-img img { width:100%; height:100%; object-fit:cover; }

        /* Sub-order text info */
        .oh-suborder-info { flex:1; min-width:0; display:flex; flex-direction:column; gap:3px; }
        .oh-suborder-name { font-size:13.5px; font-weight:700; color:#1a1a1a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .oh-suborder-qty { font-size:11.5px; color:#aaa; }

        /* Sub-order right side */
        .oh-suborder-right { display:flex; flex-direction:column; align-items:flex-end; gap:8px; flex-shrink:0; }

        /* ── Responsive ── */
        @media (max-width:900px) {
          .oh-detail-body { grid-template-columns:1fr; }
        }
        @media (max-width:768px) {
          .oh-layout { grid-template-columns:1fr; }
          .oh-sidebar { display:none; position:fixed; inset:0; z-index:200; border-radius:0; overflow-y:auto; }
          .oh-sidebar--open { display:block; }
          .oh-sidebar-close { display:flex; }
          .oh-mobile-filter-btn { display:inline-flex; }
          .oh-detail-hero-inner { flex-direction:column; align-items:flex-start; }
          .oh-detail-hero { padding:22px 20px; }
          .oh-detail-hero-img { width:80px; height:80px; }
          .oh-detail-product-name { font-size:18px; }
          /* Grouped card – tablet */
          .oh-group-header { padding:14px 16px; gap:12px; }
          .oh-suborders-list { padding:0 16px 10px; }
          .oh-suborder-row:hover { margin:0 -16px; padding-left:16px; padding-right:16px; }
        }
        @media (max-width:480px) {
          .oh-page { padding:16px 12px 40px; }
          .oh-order-card { flex-wrap:wrap; gap:12px; }
          .oh-order-right { flex-direction:row; align-items:center; width:100%; justify-content:space-between; }
          /* Grouped card – mobile */
          .oh-group-header { padding:12px 14px; gap:10px; }
          .oh-group-header .oh-order-img-wrap { width:56px; height:56px; }
          .oh-group-header .oh-order-name { font-size:13px; }
          .oh-suborder-row { gap:10px; }
          .oh-suborder-img { width:44px; height:44px; }
          .oh-suborder-name { font-size:12.5px; }
          .oh-suborder-right { gap:6px; }
          .oh-suborder-right .oh-view-btn { font-size:11.5px; }
          .oh-expand-btn { width:28px; height:28px; }
          .oh-suborders-list { padding:0 14px 10px; }
          .oh-suborder-row:hover { margin:0 -14px; padding-left:14px; padding-right:14px; }
        }


        /* Bank Details Button */
        .oh-action-btn--bank {
          background: #fdf4f8;
          color: #e91e63;
          border: 1.5px solid #f8c1d9;
        }

        .oh-action-btn--bank:hover {
          background: #e91e63;
          color: #fff;
        }

        /* Bank Modal */
      

        .oh-bank-modal {
          width: 700px;
          max-width: calc(100vw - 30px);
          max-height: calc(100vh - 40px);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .oh-bank-modal .oh-modal-header {
          flex-shrink: 0;
        }

        .oh-bank-modal .oh-modal-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 20px 26px;
        }

        .oh-bank-modal .oh-modal-footer {
          flex-shrink: 0;
        }

        .oh-bank-modal .oh-modal-body::-webkit-scrollbar {
          width: 6px;
        }

        .oh-bank-modal .oh-modal-body::-webkit-scrollbar-thumb {
          background: #e91e63;
          border-radius: 10px;
        }

        .oh-bank-modal .oh-modal-body::-webkit-scrollbar-track {
          background: #fdf4f8;
        }

        .oh-bank-section {
          margin-bottom: 22px;
        }

        .oh-bank-section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .oh-bank-section-header h6,
        .oh-bank-add-form h6 {
          margin: 0;
          color: #e91e63;
          font-size: 13px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .oh-add-bank-btn {
          background: #fff;
          border: 1px solid #f8c1d9;
          color: #e91e63;
          border-radius: 50px;
          padding: 7px 13px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .oh-bank-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 15px;
          border: 1px solid #f8c1d9;
          border-radius: 12px;
          background: #fff8fb;
        }

        .oh-bank-icon {
          width: 42px;
          height: 42px;
          border-radius: 10px;
          background: #fdf4f8;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
        }

        .oh-bank-info {
          flex: 1;
        }

        .oh-bank-info h6 {
          margin: 0 0 5px;
          color: #222;
          font-size: 14px;
        }

        .oh-bank-info p {
          margin: 2px 0;
          color: #777;
          font-size: 11.5px;
        }

        .oh-bank-default span {
          background: #e91e63;
          color: #fff;
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 700;
        }

        .oh-bank-add-form {
          border-top: 1px solid #f3e0ea;
          padding-top: 18px;
        }

        .oh-bank-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 14px;
        }

        .oh-bank-grid label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: #777;
          margin-bottom: 5px;
        }

        .oh-bank-grid input {
          width: 100%;
          box-sizing: border-box;
          border: 1.5px solid #f0d8e3;
          border-radius: 10px;
          padding: 10px 12px;
          font-size: 13px;
          outline: none;
        }

        .oh-bank-grid select {
        width: 100%;
        box-sizing: border-box;
        border: 1.5px solid #f0d8e3;
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 13px;
        outline: none;
        background: #fff;
        color: #555;
        cursor: pointer;
      }

    .oh-bank-grid select:focus {
      border-color: #e91e63;
      box-shadow: 0 0 0 3px rgba(233, 30, 99, .08);
    }

    .oh-bank-grid select:disabled {
      background: #f8f8f8;
      cursor: not-allowed;
    }

        .oh-bank-grid input:focus {
          border-color: #e91e63;
          box-shadow: 0 0 0 3px rgba(233, 30, 99, 0.08);
        }

        .oh-bank-checkbox {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 14px;
          font-size: 12.5px;
          color: #555;
        }

        .oh-bank-checkbox input {
          accent-color: #e91e63;
        }

        .oh-bank-save-btn {
          margin-top: 15px;
          background: linear-gradient(135deg, #e91e63, #c2185b);
          color: #fff;
          border: none;
          border-radius: 50px;
          padding: 10px 20px;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
        }

        
        .oh-bank-set-default-btn {
        background: #fff;
        color: #e91e63;
        border: 1px solid #e91e63;
        border-radius: 20px;
        padding: 6px 12px;
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }

.oh-bank-set-default-btn:hover {
  background: #e91e63;
  color: #fff;
}

.oh-bank-set-default-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.oh-bank-form-actions {
  display: flex;
  gap: 10px;
  margin-top: 15px;
}

.oh-bank-form-cancel-btn {
  background: #fff;
  color: #777;
  border: 1px solid #ddd;
  border-radius: 50px;
  padding: 10px 20px;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}

.oh-bank-form-cancel-btn:hover {
  background: #f5f5f5;
}

        @media (max-width: 600px) {
          .oh-bank-grid {
            grid-template-columns: 1fr;
          }

          .oh-bank-card {
            align-items: flex-start;
          }

          .oh-bank-default {
            margin-left: auto;
          }
        }
      `}</style>
    </div>
  );
};

export default OrderHistory;
