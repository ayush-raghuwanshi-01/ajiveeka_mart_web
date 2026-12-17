import React, { useEffect, useMemo, useState } from "react";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import api from "../../../services/api";
import Swal from "sweetalert2";

const ServiceProviderApprovalList = () => {
const swalCustomStyle = `
  .custom-modal-backdrop {
    z-index: 1000 !important;
  }

  .custom-modal {
    z-index: 1001 !important;
    position: relative;
  }

  .swal2-container {
    z-index: 99999 !important;
  }
`;
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");

  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);

  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [activeRow, setActiveRow] = useState(null);
  const [decision, setDecision] = useState("");
  const [remark, setRemark] = useState("");

  // ================= FETCH DATA =================

  const fetchData = async (page = currentPage, size = pageSize) => {

    setLoading(true);

    try {

      const start = (page - 1) * size;

      const res = await api.get(
        "/department/fetchServiceProviderList",
        {
          params: {
            searchBoxVal: search || "",
            iDisplayLength: size,
            iDisplayStart: start,
          },
        }
      );

      const { unwrapDataTable } = await import("../../../utils/apiResponse");
      const { aaData, iTotalRecords } = unwrapDataTable(res.data);

      const mapped = (aaData || []).map((item, idx) => ({

        id: item.id,

        sno: start + idx + 1,

        firstName: item.firstName || "",

        middleName: item.middleName || "",

        lastName: item.lastName || "",

        fullName:
          `${item.firstName || ""} ${item.middleName || ""} ${item.lastName || ""}`.trim(),

        mobileNo: item.mobileNo || "",

        emailId: item.emailId || "",

        gender: item.gender || "",

        dob: item.dob
  ? new Date(item.dob).toLocaleDateString("en-GB")
  : "",

        samagraId: item.samagraId || "",

        education: item.education || "",

        ekycStatus: item.ekycStatus || "",

        beneficiary: item.beneficiary || "",

        shgMemberCode: item.shgMemberCode || "",

        isShg: item.isShg ? "Yes" : "No",

        pincode: item.pincode || "",

        postOfficeName: item.postOfficeName || "",

        presentStateName: item.presentStateName || "",

        presentDistrictName: item.presentDistrictName || "",

        fullAddress: item.fullAddress || "",
       
        permanentHomeAddress:
  item.permanentHomeAddress || "",

permanentDistrictName:
  item.permanentDistrictName || "",

permanentPincode:
  item.permanentPincode || "",

permanentStateName:
  item.permanentStateName || "",

        status: item.status || "",

        isAvailable: item.isAvailable ? "Yes" : "No",

        isMobileVerified: item.isMobileVerified ? "Yes" : "No",

        isEmailVerified: item.isEmailVerified ? "Yes" : "No",

        approvalStatus: item.approvalStatus || "",

        rejectRemark: item.rejectRemark || "",

        financialYear: item.financialYear || "",

      createdDate: item.createdDate
  ? new Date(item.createdDate).toLocaleDateString("en-GB")
  : "",

        modifiedDate: item.modifiedDate
          ? new Date(item.modifiedDate).toLocaleString("en-GB")
          : "",

       approveDate: item.approveDate
  ? new Date(item.approveDate).toLocaleDateString("en-GB")
  : "",

      }));

      setRows(mapped);

      setTotalRecords(iTotalRecords || 0);

    } catch (err) {

      console.error(err);

      Swal.fire(
        "Error",
        "Failed to fetch service providers",
        "error"
      );

    } finally {

      setLoading(false);
    }
  };

  useEffect(() => {

    fetchData(currentPage, pageSize);

  }, [search, currentPage, pageSize]);

  // ================= ACTION =================

  const openActionModal = (row) => {

    setActiveRow(row);

    setDecision("");

    setRemark("");

    setActionModalOpen(true);
  };

  const handleSubmitAction = async (e) => {

    e.preventDefault();

    if (!decision) {
      return;
    }

    if (decision === "REJECT" && !remark.trim()) {

      Swal.fire(
        "Validation",
        "Reject remark is required",
        "warning"
      );

      return;
    }

    const confirm = await Swal.fire({
      title: "Confirm Action",
      text: `Are you sure you want to ${decision.toLowerCase()} this service provider?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes",
    });

    if (!confirm.isConfirmed) {
      return;
    }

    try {

      const res = await api.post(
        "/department/updateServiceProviderApproval",
        {
          id: activeRow.id,
          decision,
          remark:
            decision === "REJECT"
              ? remark
              : "",
        }
      );
      const { normalizeMutationResponse } = await import("../../../utils/apiResponse");
      const result = normalizeMutationResponse(res.data);
      if (!result.ok) {
        throw new Error(result.message || "Something went wrong");
      }

      Swal.fire(
        "Success",
        result.message || "Status updated successfully",
        "success"
      );

      fetchData(currentPage, pageSize);

    } catch (err) {

      console.error(err);

      Swal.fire(
        "Error",
        err?.message ||
        err?.response?.data?.message ||
        "Something went wrong",
        "error"
      );

    } finally {

      setActionModalOpen(false);
    }
  };

  // ================= STATUS BADGE =================

  const renderStatusBadge = (status) => {

    let bg = "#ffc107";

    if (status === "APPROVED") {
      bg = "#28a745";
    } else if (status === "REJECTED") {
      bg = "#dc3545";
    }

    return (
      <span
        style={{
          padding: "4px 12px",
          borderRadius: "20px",
          background: bg,
          color: "#fff",
          fontSize: "12px",
          fontWeight: "600",
        }}
      >
        {status}
      </span>
    );
  };

  // ================= COLUMNS =================

  const columns = useMemo(() => [

    {
      header: "S.No",
      accessor: "sno",
    },

    {
      header: "Full Name",
      accessor: "fullName",
    },

    {
      header: "Mobile",
      accessor: "mobileNo",
    },

    {
      header: "Email",
      accessor: "emailId",
    },

    {
      header: "Gender",
      accessor: "gender",
    },

    {
      header: "DOB",
      accessor: "dob",
    },

    {
      header: "Samagra ID",
      accessor: "samagraId",
    },

    {
      header: "Beneficiary",
      accessor: "beneficiary",
    },

    {
      header: "SHG",
      accessor: "isShg",
    },

    {
      header: "SHG Member Code",
      accessor: "shgMemberCode",
    },

    {
      header: "Education",
      accessor: "education",
    },

    {
      header: "eKYC Status",
      accessor: "ekycStatus",
    },
{
  header: "Permanent State",
  accessor: "permanentStateName",
},

{
  header: "Permanent District",
  accessor: "permanentDistrictName",
},

{
  header: "Permanent Pincode",
  accessor: "permanentPincode",
},

{
  header: "Permanent Address",
  accessor: "permanentHomeAddress",
},
    {
      header: "Present District",
      accessor: "presentDistrictName",
    },

    {
      header: "Present State",
      accessor: "presentStateName",
    },

    {
      header: "Present Pincode",
      accessor: "pincode",
    },

    {
      header: "Present Post Office",
      accessor: "postOfficeName",
    },

    {
      header: "Present Address",
      accessor: "fullAddress",
    },

    {
      header: "Mobile Verified",
      accessor: "isMobileVerified",
    },

    // {
    //   header: "Email Verified",
    //   accessor: "isEmailVerified",
    // },

    // {
    //   header: "Available",
    //   accessor: "isAvailable",
    // },

    {
      header: "Status",
      accessor: "approvalStatus",
      render: (row) =>
        renderStatusBadge(row.approvalStatus),
    },

    {
      header: "Reject Remark",
      accessor: "rejectRemark",
      render: (row) =>
        row.rejectRemark || "",
    },

    {
      header: "Financial Year",
      accessor: "financialYear",
    },

    {
      header: "Created Date",
      accessor: "createdDate",
    },

    {
      header: "Approved Date",
      accessor: "approveDate",
      render: (row) =>
        row.approveDate || "",
    },

    {
      header: "Action",
      accessor: "action",
      render: (row) => (
        <button
          className="btn-pink"
          disabled={row.approvalStatus === "APPROVED"}
          onClick={() => openActionModal(row)}
        >
          Action
        </button>
      ),
    },

  ], []);

  // ================= EXPORT =================

  const exportMapping = columns
    .filter((c) => c.accessor !== "action")
    .map((c) => ({
      label: c.header,
      key: c.accessor,
    }));

  // ================= UI =================

return (

  <>

    <style>{swalCustomStyle}</style>

    <div className="pink-box p-4 rounded shadow-sm">

      <SectionHeader
        title="Service Provider Approval List"
      />

      <DataTable
        config={{
          columns,
          data: rows,

          search,
          setSearch,

          pageSize,
          setPageSize,

          currentPage,
          setCurrentPage,

          totalRecords,

          loading,
        }}
        
      />

      {/* ================= ACTION MODAL ================= */}

      {actionModalOpen && (

        <div className="custom-modal-backdrop">

          <div className="custom-modal">

            <div className="custom-modal-header">

              <h5>
                Approve / Reject Service Provider
              </h5>

              <button
                onClick={() =>
                  setActionModalOpen(false)
                }
              >
                ×
              </button>

            </div>

            <form onSubmit={handleSubmitAction}>

              <div className="mb-2">
                <strong>Name :</strong>{" "}
                {activeRow?.fullName}
              </div>

              <div className="mb-3">
                <strong>Mobile :</strong>{" "}
                {activeRow?.mobileNo}
              </div>

              <div className="form-group">

                <label>Decision</label>

                <select
                  className="form-control"
                  value={decision}
                  onChange={(e) =>
                    setDecision(e.target.value)
                  }
                  required
                >
                  <option value="">
                    Select Decision
                  </option>

                  <option value="APPROVE">
                    Approve
                  </option>

                  <option value="REJECT">
                    Reject
                  </option>

                </select>

              </div>

              {decision === "REJECT" && (

                <div className="form-group mt-3">

                  <label>Reject Remark</label>

                  <textarea
                    className="form-control"
                    rows={3}
                    value={remark}
                    onChange={(e) =>
                      setRemark(e.target.value)
                    }
                    placeholder="Enter reject remark"
                    required
                  />

                </div>
              )}

              <div className="mt-4 text-end">

                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                >
                  Submit
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

        </div>

  </>

);
  
};

export default ServiceProviderApprovalList;