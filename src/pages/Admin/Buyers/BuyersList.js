import React, { useCallback, useMemo } from "react";
import { useDispatch } from "react-redux";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable1 from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";
import { fetchBuyers } from "../../../features/buyers/buyersSlice";
import { isAction } from "@reduxjs/toolkit";

const BuyersList = () => {
  const dispatch = useDispatch();

  const formatDate = (dateStr) => {
    if (!dateStr) return "NA";

    const date = new Date(dateStr);

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",

    });
  };

const safeValue = (value) => {
  return value === null || value === undefined || value === ""
    ? "-"
    : value;
};


  // Pagination API
  const fetchBuyersApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const response = await dispatch(
        fetchBuyers({ search, sortField, sortOrder, page, pageSize })
      ).unwrap();
   




const mappedData = (response.data || []).map((item) => ({
  ...item,

  username: safeValue(
    (item.users && item.users.username) ||
    item.mobileNo ||
    item.emailId
  ),

  fullName: safeValue(
    `${item.firstName || ""} ${item.lastName || ""}`.trim()
  ),

  mobileNo: safeValue(item.mobileNo),
  emailId: safeValue(item.emailId),
  gender: safeValue(item.gender),

  presentCity: safeValue(item.presentCity),
  presentStateName: safeValue(item.presentStateName),
  presentDistrictName: safeValue(item.presentDistrictName),
  presentPostofficeName: safeValue(item.presentPostofficeName),

  permanentCity: safeValue(item.permanentCity),
  permanentStateName: safeValue(item.permanentStateName),
  permanentDistrictName: safeValue(item.permanentDistrictName),
  permanentPostofficeName: safeValue(item.permanentPostofficeName),

  presentPinCode: safeValue(item.presentPinCode),
  permanentPinCode: safeValue(item.permanentPinCode),

  presentFullAddress: safeValue(item.presentFullAddress),
  permanentFullAddress: safeValue(item.permanentFullAddress),

  status: safeValue(item.status),
  customerType: safeValue(item.customerType),

  isMobileVerified: item.isMobileVerified ? "Yes" : "No",
  isEmailVerified: item.isEmailVerified ? "Yes" : "No",
  isApproved: item.isApproved ? "Yes" : "No",

  createdDate: safeValue(formatDate(item.createdDate)),
  modifiedDate: safeValue(formatDate(item.modifiedDate)),
}));

  console.log("resp ::",response)
      
      return {
        data: mappedData,
        totalRecords: response.totalRecords,
      };
    },
    [dispatch]
  );


  // Export full data API
  const fetchFullExportApi = useCallback(async () => {
    const response = await dispatch(
      fetchBuyers({ page: 1, pageSize: 100000 })
    ).unwrap();

    return (response.data || []).map((item) => ({
      ...item,
      username:
        (item.users && item.users.username) ||
        item.mobileNo ||
        item.emailId ||
        "",
      fullName: `${item.firstName || ""} ${item.lastName || ""}`.trim(),
      status: item.status || "NA",
      customerType: item.customerType || "NA",
      gender: item.gender || "NA",
      isMobileVerified: item.isMobileVerified ? "Yes" : "No",
      isEmailVerified: item.isEmailVerified ? "Yes" : "No",
      isApproved: item.isApproved ? "Yes" : "No",


    }));
  }, [dispatch]);



  const {
    data,
    search,
    setSearch,
    sortField,
    sortOrder,
    handleSort,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    totalRecords,
    loading,
    error,
    fetchFullData,
  } = usePaginatedData(fetchBuyersApi, "firstName", fetchFullExportApi);



  // ✅ ALL RESPONSE FIELDS AS COLUMNS
  const columns = useMemo(
    () => [
      {
        header: "S.No",
        accessor: "sno",
        render: (_, idx) => (currentPage - 1) * pageSize + idx + 1,
      },
      
  
      { header: "Username", accessor: "username", sortable: true },
      { header: "Full Name", accessor: "fullName", sortable: true },
     // { header: "First Name", accessor: "firstName", sortable: true },
     // { header: "Last Name", accessor: "lastName", sortable: true },
      { header: "Mobile No", accessor: "mobileNo", sortable: true },
      { header: "Email ID", accessor: "emailId", sortable: true },
      { header: "Gender", accessor: "gender", sortable: true },
     // { header: "Customer Type", accessor: "customerType", sortable: true },
      //{ header: "Status", accessor: "status", sortable: true },
     // { header: "Mobile Verified", accessor: "isMobileVerified" },
    //  { header: "Email Verified", accessor: "isEmailVerified" },
     // { header: "Approved", accessor: "isApproved" },

      // Address
      { header: "Present City", accessor: "presentCity" },

       { header: "Present State ", accessor: "presentStateName" },
       { header: "Present District ", accessor: "presentDistrictName" },
       { header: "Present Postoffice ", accessor: "presentPostofficeName" },
        { header: "Present Pincode", accessor: "presentPinCode" },
      { header: "Present Address", accessor: "presentFullAddress" },
       { header: "Permanent State ", accessor: "permanentStateName" },
       { header: "Permanent District ", accessor: "permanentDistrictName" },
       { header: "Permanent Office Name ", accessor: "permanentPostofficeName" },

     

      { header: "Permanent City", accessor: "permanentCity" },
      { header: "Permanent Pincode", accessor: "permanentPinCode" },
      { header: "Permanent Address", accessor: "permanentFullAddress" },

      // Dates
      { header: "Created Date", accessor: "createdDate", sortable: true },
      { header: "Modified Date", accessor: "modifiedDate", sortable: true },
    ],
    [currentPage, pageSize]
  );

  const exportMapping = useMemo(
    () => [
      { label: "Username", key: "username"},
      { label: "Full Name", key: "fullName" },
     // { label: "First Name", key: "firstName"},
     // { label: "Last Name", key: "lastName"},
      { label: "Mobile No", key: "mobileNo" },
      { label: "Email ID", key: "emailId" },
      { label: "Gender", key: "gender"},
     // { label: "Customer Type", key: "customerType"},
      //{ label: "Status", key: "status"},
     // { label: "Mobile Verified", key: "isMobileVerified" },
    //  { label: "Email Verified", key: "isEmailVerified" },
     // { label: "Approved", key: "isApproved" },

      // Address
      { label: "Present City", key: "presentCity" },

       { label: "Present State ", key: "presentStateName" },
      //  { label: "Present District ", key: "presentDistrictName" },
      //  { label: "Present Postoffice ", key: "presentPostofficeName" },
       { label: "Permanent State ", key: "permanentStateName" },
      //  { label: "Permanent District ", key: "permanentDistrictName" },
      //  { label: "Permanent Office Name ", key: "permanentPostofficeName" },

       { label: "Present Pincode", key: "presentPinCode" },
      // { label: "Present Address", key: "presentFullAddress" },

      // { label: "Permanent City", key: "permanentCity" },
      { label: "Permanent Pincode", key: "permanentPinCode" },
      // { label: "Permanent Address", key: "permanentFullAddress" },

      // Dates
      // { label: "Created Date", key: "createdDate"},
      // { label: "Modified Date", key: "modifiedDate" },
    ],
    []
  );

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Customer's List" />
      <DataTable1
        config={{
          columns,
          data,
          search,
          setSearch,
          sortField,
          sortOrder,
          handleSort,
          pageSize,
          setPageSize,
          currentPage,
          setCurrentPage,
          totalRecords,
          loading,
          error,
          fetchFullData,
          
        }}
        export={{
          mapping: exportMapping,
          fileName: "Customer's_List",
        }}
      />
    </div>
  );
};

export default BuyersList;
