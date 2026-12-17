import React, { useEffect, useMemo, useState } from "react";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import api from "../../../services/api";
import Swal from "sweetalert2";

const ServiceRequestList = () => {

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);

    const [search, setSearch] = useState("");

    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    //================ FETCH DATA =================

    const fetchData = async (
        page = currentPage,
        size = pageSize
    ) => {

        setLoading(true);

        try {

            const start = (page - 1) * size;

            const response = await api.get(
                "/department/districtServiceRequest/list",
                {
                    params: {
                        searchBoxVal: search || "",
                        iDisplayLength: size,
                        iDisplayStart: start
                    }
                }
            );

            const { unwrapDataTable } = await import("../../../utils/apiResponse");
            const { aaData, iTotalRecords } = unwrapDataTable(response.data);

            const mappedData = (aaData || []).map(
                (item, index) => ({

                    requestId: item.requestId,

                    sno: start + index + 1,

                    userId: item.userId,

                    username: item.username,

                    districtId: item.districtId,

                    districtName: item.districtName,

                    statusId: item.statusId,

                    statusName: item.statusName,

                    isActive: item.isActive,

                    requestDate: item.requestDate

                })
            );

            setRows(mappedData);
            setTotalRecords(iTotalRecords || 0);

        } catch (error) {

            console.error(error);

            Swal.fire(
                "Error",
                "Failed to fetch requests.",
                "error"
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        fetchData(currentPage, pageSize);

    }, [search, currentPage, pageSize]);

    //================ APPROVE =================

    const approveRequest = (row) => {

        Swal.fire({

            title: "Approve Request?",
            text: `Approve wheels service for ${row.districtName}?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Approve",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#28a745"

        }).then(async (result) => {

            if (!result.isConfirmed) return;

            try {

                const response = await api.put(
                    "/department/districtServiceRequest/approve",
                    null,
                    {
                        params: {
                            requestId: row.requestId
                        }
                    }
                );

                if (response.data.status) {

                    Swal.fire(
                        "Success",
                        response.data.message,
                        "success"
                    );

                    fetchData(currentPage, pageSize);

                } else {

                    Swal.fire(
                        "Warning",
                        response.data.message,
                        "warning"
                    );

                }

            } catch (error) {

                console.error(error);

                Swal.fire(
                    "Error",
                    error?.response?.data?.message ||
                    "Unable to approve request.",
                    "error"
                );

            }

        });

    };
    const formatDate = (date) => {

        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });

    };
    //================ STATUS =================

    const renderStatus = (status) => {

        let bg = "#ffc107";
        const value = (status || "").toUpperCase();

        if (value === "APPROVED" || value === "ACCEPTED") {
            bg = "#28a745";
        } else if (value === "REJECTED") {
            bg = "#dc3545";
        }

        return (
            <span
                style={{
                    background: bg,
                    color: "#fff",
                    padding: "5px 15px",
                    borderRadius: "20px",
                    fontWeight: "600",
                    fontSize: "12px"
                }}
            >
                {status}
            </span>
        );
    }; const columns = useMemo(
        () => [
            {
                header: "S.No",
                accessor: "sno"
            },

            // {
            // header:"Username",
            // accessor:"username"
            // },
            {
                header: "District",
                accessor: "districtName"
            },

            {
                header: "Request Date",
                accessor: "requestDate",
                render: (row) => formatDate(row.requestDate)
            },
            {
                header: "Status",
                accessor: "statusName",
                render: (row) => renderStatus(row.statusName)
            },
            {
                header: "Active",
                accessor: "isActive",
                render: (row) => (
                    <span
                        style={{
                            color: row.isActive ? "green" : "red",
                            fontWeight: "600"
                        }}
                    >
                        {row.isActive ? "Yes" : "No"}
                    </span>
                )
            },
            {
                header: "Action",
                accessor: "action",
                render: (row) => (

                    <button
                        className="btn-pink"
                        disabled={
                            ["APPROVED", "ACCEPTED"].includes(
                                (row.statusName || "").toUpperCase()
                            )
                        }
                        onClick={() => approveRequest(row)}
                    >
                        {
                            (row.statusName || "").toUpperCase() === "APPROVED"
                                ? "Approved"
                                : "Approve"
                        }
                    </button>

                )
            }
        ],
        []
    ); return (
        <>
            <div className="pink-box p-4 rounded shadow-sm">

                <SectionHeader title="District Service Request List" />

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

                        loading
                    }}
                />

            </div>
        </>
    );

};

export default ServiceRequestList;