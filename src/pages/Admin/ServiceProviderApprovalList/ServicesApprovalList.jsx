import React, { useEffect, useMemo, useState } from "react";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import api from "../../../services/api";
import Swal from "sweetalert2";

const ServicesApprovalList = () => {
  const swalCustomStyle = `
    .custom-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      z-index: 1000;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .custom-modal {
      background: #fff;
      width: 700px;
      max-width: 95%;
      border-radius: 10px;
      padding: 20px;
    }

    .custom-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }

    .custom-modal-header button {
      border: none;
      background: transparent;
      font-size: 22px;
      cursor: pointer;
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

  const fetchData = async (
    page = currentPage,
    size = pageSize
  ) => {
    setLoading(true);

    try {
      const start = (page - 1) * size;

      const response = await api.get(
        "/department/fetchApprovedServices",
        {
          params: {
            searchBoxVal: search || "",
            iDisplayLength: size,
            iDisplayStart: start,
          },
        }
      );

      const { unwrapDataTable } = await import("../../../utils/apiResponse");
      const { aaData, iTotalRecords } = unwrapDataTable(response.data);

      const mappedData = (aaData || []).map(
        (item, index) => ({
          id: item.id,

          sno: start + index + 1,

          serviceProviderId:
            item.serviceProviderId,

          serviceProviderName:
            item.serviceProviderName,

          samagraId: item.samagraId,

          emailId: item.emailId,

          mobileNo: item.mobileNo,

          serviceId: item.serviceId,

          serviceName: item.serviceName,

          categoryId: item.categoryId,

          categoryName: item.categoryName,

          subCategoryId:
            item.subCategoryId,

          subCategoryName:
            item.subCategoryName,

          serviceDescription:
            item.serviceDescription,

          serviceCost: item.serviceCost,

          gstPercent: item.gstPercent,

          documentPath:
            item.documentPath,

          subscriptionAmount:
            item.subscriptionAmount,

          approvalStatus:
            item.approvalStatus,

          rejectRemark:
            item.rejectRemark,
        })
      );

      setRows(mappedData);
      setTotalRecords(iTotalRecords || 0);
    } catch (error) {
      console.error(error);

      Swal.fire(
        "Error",
        "Failed to fetch services",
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
      Swal.fire(
        "Validation",
        "Please select decision",
        "warning"
      );
      return;
    }

    if (
      decision === "REJECT" &&
      !remark.trim()
    ) {
      Swal.fire(
        "Validation",
        "Reject remark is required",
        "warning"
      );
      return;
    }
await api.post(
  "/department/updateServiceApproval",
  {
    id: activeRow.id,
    decision,
    remark:
      decision === "REJECT"
        ? remark
        : ""
  }
);
console.log("activeRow",activeRow);

Swal.fire(
  "Success",
  "Service status updated successfully",
  "success"
);

fetchData(currentPage, pageSize);

  

    setActionModalOpen(false);
  };

  // ================= STATUS =================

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

  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
      },

      {
        header: "Provider Name",
        accessor: "serviceProviderName",
      },

      {
        header: "Samagra ID",
        accessor: "samagraId",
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
        header: "Service ID",
        accessor: "serviceId",
      },

      {
        header: "Service Name",
        accessor: "serviceName",
      },

      {
        header: "Category",
        accessor: "categoryName",
      },

      {
        header: "Sub Category",
        accessor: "subCategoryName",
      },

      {
        header: "Description",
        accessor: "serviceDescription",
      },

      {
        header: "Service Cost",
        accessor: "serviceCost",
      },

      {
        header: "GST %",
        accessor: "gstPercent",
      },

      {
        header: "Subscription Amount",
        accessor: "subscriptionAmount",
      },

    //   {
    //     header: "Document",
    //     accessor: "documentPath",
    //     render: (row) =>
    //       row.documentPath ? (
    //         <a
    //           href={`${process.env.REACT_APP_BASE_URL}/${row.documentPath}`}
    //           target="_blank"
    //           rel="noreferrer"
    //         >
    //           View
    //         </a>
    //       ) : (
    //         "NA"
    //       ),
    //   },
    {
  header: "Document",
  accessor: "documentPath",
  render: (row) =>
    row.documentPath ? (
      <a
        href={`${process.env.REACT_APP_API_URL}${row.documentPath}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        View Document
      </a>
    ) : (
      "NA"
    ),
},

      {
        header: "Approval Status",
        accessor: "approvalStatus",
        render: (row) =>
          renderStatusBadge(
            row.approvalStatus
          ),
      },

      {
        header: "Reject Remark",
        accessor: "rejectRemark",
        render: (row) =>
          row.rejectRemark || "",
      },

      {
        header: "Action",
        accessor: "action",
        render: (row) => (
          <button
            className="btn-pink"
            disabled={
              row.approvalStatus ===
                "APPROVED" ||
              row.approvalStatus ===
                "REJECTED"
            }
            onClick={() =>
              openActionModal(row)
            }
          >
            Action
          </button>
        ),
      },
    ],
    []
  );

  // ================= UI =================

  return (
    <>
      <style>{swalCustomStyle}</style>

      <div className="pink-box p-4 rounded shadow-sm">
        <SectionHeader
          title="Services Approval List"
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

        {actionModalOpen && (
          <div className="custom-modal-backdrop">
            <div className="custom-modal">
              <div className="custom-modal-header">
                <h5>
                  Approve / Reject Service
                </h5>

                <button
                  onClick={() =>
                    setActionModalOpen(
                      false
                    )
                  }
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={
                  handleSubmitAction
                }
              >
                <div className="mb-2">
                  <strong>
                    Provider :
                  </strong>{" "}
                  {
                    activeRow?.serviceProviderName
                  }
                </div>

                <div className="mb-2">
                  <strong>
                    Service :
                  </strong>{" "}
                  {
                    activeRow?.serviceName
                  }
                </div>

                <div className="mb-3">
                  <strong>
                    Mobile :
                  </strong>{" "}
                  {activeRow?.mobileNo}
                </div>

                <div className="form-group">
                  <label>
                    Decision
                  </label>

                  <select
                    className="form-control"
                    value={decision}
                    onChange={(e) =>
                      setDecision(
                        e.target.value
                      )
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

                {decision ===
                  "REJECT" && (
                  <div className="form-group mt-3">
                    <label>
                      Reject Remark
                    </label>

                    <textarea
                      className="form-control"
                      rows={3}
                      value={remark}
                      onChange={(e) =>
                        setRemark(
                          e.target.value
                        )
                      }
                      required
                    />
                  </div>
                )}

                <div className="text-end mt-4">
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

export default ServicesApprovalList;