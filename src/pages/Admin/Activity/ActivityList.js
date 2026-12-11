import React, { useCallback, useMemo, useEffect, useState, useRef } from "react";
import { useDispatch } from "react-redux";
import SectionHeader from "../../../components/Shared/SectionHeader";
import DataTable from "../../../components/Shared/AdminStyles/DataTable";
import { usePaginatedData } from "../../../hooks/usePaginatedData";

import { fetchDistrictDemography } from "../../../features/department/departmentSlice";
import {
  fetchMemberActivityList,
  fetchAllMemberActivityForExport,
} from "../../../features/ActivityList/ActivityListSlice";

// Map API response to table row
const mapApiItemToRow = (item) => ({
  sno: item.index ?? "",
  district: item?.location?.district?.demoGraphyNameEnglish ?? item?.district,
  block: item?.location?.block?.demoGraphyNameEnglish ?? item?.block,
  shgCode: item.shgGroupCode ??item?.shgCode,
  memberCode: item.memberCode ?? "",
  memberName: item.memberName ?? "",
  categoryName: item.categoryName ?? "",
  subCategory: item.subCategoryName ?? item?.subCategory,
  activityName: item.activityName ?? "",
  __raw: item,
});

const ActivityList = () => {
  const dispatch = useDispatch();
  const [districtList, setDistrictList] = useState([]);
  const [filterDistrict, setFilterDistrict] = useState("");
  const [filterBlock, setFilterBlock] = useState("");
  const firstRun = useRef(true);

  /** Load Districts */
  useEffect(() => {
    const loadDistricts = async () => {
      try {
        const res = await dispatch(fetchDistrictDemography()).unwrap();
        setDistrictList(
          (res || []).map((d) => ({ label: d.demoGraphyNameEnglish, value: d.demoGraphyId }))
        );
      } catch (err) {
        console.error("Failed to load districts:", err);
      }
    };
    loadDistricts();
  }, [dispatch]);

  /** Paginated API using slice */
  const fetchActivityApi = useCallback(
    async ({ search, sortField, sortOrder, page, pageSize }) => {
      const sortMap = {
        district: 0,
        block: 1,
        shgCode: 2,
        memberCode: 3,
        memberName: 4,
        categoryName: 5,
        subCategory: 6,
        activityName: 7,
      };
      const sortCol = sortField ? sortMap[sortField] : 0;

      const res = await dispatch(
        fetchMemberActivityList({
          search,
          page,
          pageSize,
          sortCol,
          sortDir: sortOrder || "asc",
          district: filterDistrict,
          block: filterBlock,
        })
      ).unwrap();

      return {
        data: (res.data || []).map(mapApiItemToRow),
        totalRecords: res.totalRecords,
      };
    },
    [dispatch, filterDistrict, filterBlock]
  );

  /** Full export API */
  const fetchFullExportApi = useCallback(async () => {
  const res = await dispatch(
    fetchAllMemberActivityForExport({ district: filterDistrict, block: filterBlock })
  ).unwrap();
console.log("res::",res)
  return (res || []).map((item) =>
    mapApiItemToRow({...item}) 
  );
}, [dispatch, filterDistrict, filterBlock]);

  /** Table Hook */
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
    fetchFullData,
    setFilters,
    totalRecords,
    loading,
    error,
  } = usePaginatedData(fetchActivityApi, "memberCode", fetchFullExportApi);

  /** Refresh table on filter change */
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setFilters((p) => ({ ...p, refreshFlag: Date.now() }));
  }, [filterDistrict, filterBlock, setFilters]);

  /** Table Columns */
  const columns = useMemo(
    () => [
      { header: "S.No", accessor: "sno", render: (_, i) => (currentPage - 1) * pageSize + i + 1 },
      { header: "DISTRICT", accessor: "district" },
      { header: "BLOCK", accessor: "block" },
      { header: "SHG GROUP CODE", accessor: "shgCode" },
      { header: "MEMBER CODE", accessor: "memberCode" },
      { header: "MEMBER NAME", accessor: "memberName" },
      { header: "CATEGORY NAME", accessor: "categoryName" },
      { header: "SUB CATEGORY", accessor: "subCategory" },
      { header: "ACTIVITY NAME", accessor: "activityName" },
    ],
    [currentPage, pageSize]
  );

  /** Export Mapping */
  const exportMapping = [
    { label: "District", key: "district" },
    { label: "Block", key: "block" },
    { label: "SHG Code", key: "shgCode" },
    { label: "Member Code", key: "memberCode" },
    { label: "Member Name", key: "memberName" },
    { label: "Category Name", key: "categoryName" },
    { label: "Sub Category", key: "subCategory" },
    { label: "Activity Name", key: "activityName" },
  ];

  /** Filters Config */
  const filterConfig = useMemo(
    () => ({
      district: {
        label: "District",
        type: "dropdown",
        options: [{ label: "All", value: "" }, ...districtList],
        value: filterDistrict,
        onChange: setFilterDistrict,
      },
    }),
    [districtList, filterDistrict, filterBlock]
  );

  return (
    <div className="pink-box p-4 rounded shadow-sm">
      <SectionHeader title="Member Activity List" />
      <DataTable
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
          filters: filterConfig,
          filterableColumns: ["district"],
        }}
        export={{ mapping: exportMapping, fileName: "Member_Activity_List", fetchFullData }}
      />
    </div>
  );
};

export default ActivityList;
