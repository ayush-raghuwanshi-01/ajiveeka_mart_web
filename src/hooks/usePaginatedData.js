import { useState, useEffect, useCallback, useRef } from "react";

export const usePaginatedData = (
  fetchApi,
  defaultSortField = "name",
  fetchFullExportApi = null,
  { initialPageSize = 5 } = {}
) => {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  const [sortField, setSortField] = useState(defaultSortField);
  const [sortOrder, setSortOrder] = useState("asc");
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [filters, setFilters] = useState({}); // <-- Added filter state

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const exportCacheRef = useRef(null);

  // 🔹 Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // 🔹 Reset page to 1 when pageSize changes
  useEffect(() => {
    setCurrentPage(1);
  }, [pageSize]);

  // 🔹 Fetch paginated data
  const fetchData = useCallback(async () => {
    if (!fetchApi) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetchApi({
        search: debouncedSearch,
        sortField,
        sortOrder,
        page: currentPage,
        pageSize,
        filters, // <-- pass filters if provided
      });

      setData(res.data || []);
      setTotalRecords(res.totalRecords || 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [fetchApi, debouncedSearch, sortField, sortOrder, currentPage, pageSize, filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 🔹 Lazy full export data (cached)
  const fetchFullData = useCallback(async () => {
    if (exportCacheRef.current) return exportCacheRef.current;
    if (!fetchFullExportApi) return [];

    try {
      const fullData = await fetchFullExportApi(filters); // <-- pass filters to export
      exportCacheRef.current = fullData;
      return fullData;
    } catch (err) {
      console.error("Error fetching full export data:", err);
      return [];
    }
  }, [fetchFullExportApi, filters]);

  // 🔹 Sorting logic
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  return {
    data,
    search,
    setSearch,
    filters,        // <-- expose filters
    setFilters,     // <-- expose setter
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
    fetchFullData, // full export data (lazy cached)
  };
};
