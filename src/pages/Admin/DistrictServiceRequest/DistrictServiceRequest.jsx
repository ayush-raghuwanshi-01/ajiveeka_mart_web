import React, { useEffect, useState } from "react";
import SectionHeader from "../../../components/Shared/SectionHeader";
import api from "../../../services/api";
import Swal from "sweetalert2";

const DistrictServiceRequest = () => {

    const [loading, setLoading] = useState(true);
    const [btnLoading, setBtnLoading] = useState(false);
    const [requestData, setRequestData] = useState(null);

    useEffect(() => {
        fetchMyRequest();
    }, []);

    //================ FETCH REQUEST ===================

    const fetchMyRequest = async () => {

        try {

            setLoading(true);

            const response = await api.get("/department/districtServiceRequest/myRequest");

            if (response.data.status) {

                if (response.data.object) {
                    setRequestData(response.data.object);
                } else {
                    setRequestData(null);
                }

            } else {
                Swal.fire({
                    icon: "error",
                    title: "Error",
                    text: response.data.message
                });
            }

        } catch (error) {

            console.error(error);

            Swal.fire({
                icon: "error",
                title: "Error",
                text: error?.response?.data?.message || "Unable to fetch request."
            });

        } finally {
            setLoading(false);
        }

    };

    //================ APPLY REQUEST ===================

    const applyRequest = () => {

        Swal.fire({
            title: "Apply for Wheels Service?",
            text: "Do you want to submit your request?",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Apply",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#d63384"
        }).then(async (result) => {

            if (!result.isConfirmed) return;

            try {

                setBtnLoading(true);

                const response = await api.post("/department/districtServiceRequest");

                if (response.data.status) {

                    Swal.fire({
                        icon: "success",
                        title: "Success",
                        text: response.data.message
                    });

                    fetchMyRequest();

                } else {

                    Swal.fire({
                        icon: "warning",
                        title: "Warning",
                        text: response.data.message
                    });

                }

            } catch (error) {

                console.error(error);

                Swal.fire({
                    icon: "error",
                    title: "Error",
                    text: error?.response?.data?.message || "Unable to submit request."
                });

            } finally {
                setBtnLoading(false);
            }

        });

    };

    //================ STATUS BADGE ===================

    const getStatusStyle = (status) => {

        switch ((status || "").toUpperCase()) {

            case "APPROVED":
                return {
                    background: "#28a745",
                    color: "#fff"
                };

            case "REJECTED":
                return {
                    background: "#dc3545",
                    color: "#fff"
                };

            default:
                return {
                    background: "#ffc107",
                    color: "#000"
                };

        }

    };
    const formatDate = (date) => {

        if (!date) return "-";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            // hour:"2-digit",
            // minute:"2-digit",
            // hour12:true
        });

    };

    return (
        <>
            <div className="pink-box p-4 rounded shadow-sm">
                <SectionHeader title="District Wheels Service" />

                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary" />
                        <p className="mt-3 mb-0">Loading...</p>
                    </div>
                ) : (

                    requestData ? (
                        <div className="card border-0 shadow-sm">
                            <div className="card-header bg-success text-white fw-bold">
                                Request Details
                            </div>

                            <div className="card-body">

                                <div className="row mb-3">
                                    <div className="col-md-4 fw-bold">District</div>
                                    <div className="col-md-8">
                                        {requestData.districtName}
                                    </div>
                                </div>

                                {/* <div className="row mb-3">
<div className="col-md-4 fw-bold">Request Id</div>
<div className="col-md-8">
#{requestData.requestId}
</div>
</div> */}

                                <div className="row mb-3">
                                    <div className="col-md-4 fw-bold">Applied On</div>
                                    <div className="col-md-8">
                                        {formatDate(requestData.createdOn)}
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="col-md-4 fw-bold">
                                        Status
                                    </div>

                                    <div className="col-md-8">
                                        <span
                                            style={{
                                                ...getStatusStyle(requestData.statusName),
                                                padding: "6px 18px",
                                                borderRadius: "20px",
                                                fontWeight: "600",
                                                fontSize: "13px"
                                            }}
                                        >
                                            {requestData.statusName}
                                        </span>
                                    </div>

                                </div>

                            </div>
                        </div>

                    ) : (

                        <div className="card border-0 shadow-sm">

                            <div className="card-body text-center py-5">

                                <h4 className="mb-3">
                                    Apply for Wheels Service
                                </h4>

                                <p className="text-muted mb-4">
                                    You have not submitted any request yet.
                                    Click the button below to apply for Wheels Service.
                                </p>

                                <button
                                    className="btn btn-pink"
                                    style={{
                                        minWidth: "220px"
                                    }}
                                    disabled={btnLoading}
                                    onClick={applyRequest}
                                >

                                    {btnLoading ?
                                        <>
                                            <span
                                                className="spinner-border spinner-border-sm me-2"
                                            />
                                            Submitting...
                                        </>
                                        :
                                        "Apply for Wheels Service"
                                    }

                                </button>

                            </div>

                        </div>

                    )

                )}

            </div>
        </>
    );
};

export default DistrictServiceRequest;