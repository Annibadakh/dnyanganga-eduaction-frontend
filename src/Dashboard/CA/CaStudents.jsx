import { useState, useEffect } from "react";
import api from "../../Api";
import { useAuth } from "../../Context/AuthContext";
import CustomMultiSelect from "../Generic/CustomMultiSelect";
import Button from "../Generic/Button";
import { DateRangeFilter, FilterPanel, FilterSearch, FilterSelect } from "../Generic/FilterControls";
import PdfViewerModal from "../Generic/PdfViewerModal";
import DataTable from "../Generic/DataTable";
import Pagination from "../Generic/Pagination";
import { Download, Users, Banknote, Percent } from "lucide-react";
import notify from "../../utils/notify";

const StatCard = ({ title, value, subtitle, icon: Icon, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200 text-blue-600",
    green: "bg-green-50 border-green-200 text-green-600",
    indigo: "bg-indigo-50 border-indigo-200 text-indigo-600",
    purple: "bg-purple-50 border-purple-200 text-purple-600",
    amber: "bg-amber-50 border-amber-200 text-amber-600",
  };

  return (
    <div
      className={`${colorClasses[color]} border-2 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold mb-1">{value}</p>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
        {Icon && <Icon className="w-12 h-12 opacity-20" />}
      </div>
    </div>
  );
};

const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");

const TYPE_OPTIONS = [
  { value: "", label: "All" },
  { value: "GST", label: "GST" },
  { value: "NON_GST", label: "NON-GST" },
];
const SORT_BY_OPTIONS = [
  { value: "invoiceDate", label: "Invoice Date" },
  { value: "invoiceNumber", label: "Invoice Number" },
  { value: "studentId", label: "Student ID" },
];
const SORT_ORDER_OPTIONS = [
  { value: "asc", label: "Ascending" },
  { value: "desc", label: "Descending" },
];
const DEFAULT_SORT_BY = "invoiceDate";
const DEFAULT_SORT_ORDER = "asc";

export default function CaStudents() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    totalAmount: 0,
    totalGstAmount: 0,
    totalNonGstAmount: 0,
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [standardOptions, setStandardOptions] = useState([]);
  const [selectedStandard, setSelectedStandard] = useState([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Bill type (GST / NON_GST, "" = both) and search (name / student ID /
  // invoice number). The search box is debounced into `search`.
  const [billType, setBillType] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const next = searchInput.trim();
    if (next === search) return undefined;
    const id = setTimeout(() => {
      setSearch(next);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(id);
  }, [searchInput, search]);

  // Sort (server-side, same order in the table and the Excel)
  const [sortBy, setSortBy] = useState(DEFAULT_SORT_BY);
  const [sortOrder, setSortOrder] = useState(DEFAULT_SORT_ORDER);

  // PDF
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfFileName, setPdfFileName] = useState("");
  const [pdfSubTitle, setPdfSubTitle] = useState("");
  const [showPdf, setShowPdf] = useState(false);
  const [loadingPdfId, setLoadingPdfId] = useState(null);

  const [downloadingExcel, setDownloadingExcel] = useState(false);

  const handleDownloadExcel = async () => {
    try {
      setDownloadingExcel(true);
      const params = {
        standard:
          selectedStandard && selectedStandard.length > 0
            ? selectedStandard.map((s) => s.value).join(",")
            : "",
        dateFrom,
        dateTo,
        type: billType,
        search,
        sortBy,
        sortOrder,
      };
      const response = await api.get("/ca/students/export", {
        params,
        responseType: "blob",
      });
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ca-gst-students-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download Excel", err);
      notify.error("Excel download failed.");
    } finally {
      setDownloadingExcel(false);
    }
  };

  useEffect(() => {
    api
      .get("/ca/standards")
      .then((res) => {
        const data = res.data?.data || [];
        setStandardOptions(data.map((s) => ({ value: s.name, label: s.name })));
      })
      .catch((err) => console.error("Error fetching standards", err));
  }, []);

  const fetchData = () => {
    setLoading(true);
    const params = {
      page: currentPage,
      limit: itemsPerPage,
      standard:
        selectedStandard && selectedStandard.length > 0
          ? selectedStandard.map((s) => s.value).join(",")
          : "",
      dateFrom,
      dateTo,
      type: billType,
      search,
      sortBy,
      sortOrder,
    };
    api
      .get("/ca/students", { params })
      .then((res) => {
        setRows(res.data?.data || []);
        // console.log("Fetched rows:", res.data?.data || []);
        setSummary(
          res.data?.summary || {
            totalStudents: 0,
            totalAmount: 0,
            totalGstAmount: 0,
            totalNonGstAmount: 0,
          },
        );
        setTotalCount(res.data?.totalCount || 0);
        setTotalPages(res.data?.totalPages || 1);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch GST students", err);
        setError("Failed to load data");
        setLoading(false);
      });
  };

  // Single effect drives every fetch — page changes, page-size changes, or any
  // filter change. Filters reset currentPage via withPageReset/clearFilters,
  // which batches with the setter call so this effect fires exactly once per change.
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, itemsPerPage, selectedStandard, dateFrom, dateTo, billType, search, sortBy, sortOrder]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (size) => {
    setItemsPerPage(size);
    setCurrentPage(1);
  };

  // Wraps a filter setter so changing a filter also resets to page 1, batched
  // into the same render so the fetch effect above only runs once.
  const withPageReset = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSelectedStandard([]);
    setDateFrom("");
    setDateTo("");
    setBillType("");
    setSearchInput("");
    setSearch("");
    setSortBy(DEFAULT_SORT_BY);
    setSortOrder(DEFAULT_SORT_ORDER);
    setCurrentPage(1);
  };

  const hasActiveFilters =
    selectedStandard.length > 0 ||
    dateFrom ||
    dateTo ||
    billType ||
    searchInput ||
    sortBy !== DEFAULT_SORT_BY ||
    sortOrder !== DEFAULT_SORT_ORDER;

  const handleViewPdf = async (row) => {
    try {
      setLoadingPdfId(row.studentId);
      const response = await api.get("/pdf/payment-receipt", {
        params: { studentId: row.studentId },
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      setPdfUrl(window.URL.createObjectURL(blob));
      setPdfFileName(
        `${row.studentName.replace(/\s+/g, "_") || "student"}_GST_RECEIPT.pdf`,
      );
      setPdfSubTitle(`${row.studentName} (ID: ${row.studentId})`);
      setShowPdf(true);
    } catch (err) {
      notify.error(
        err.response?.status === 403
          ? "Unauthorized"
          : "Receipt download failed.",
      );
      console.error(err);
    } finally {
      setLoadingPdfId(null);
    }
  };

  const handleClosePdf = () => {
    setShowPdf(false);
    if (pdfUrl) window.URL.revokeObjectURL(pdfUrl);
    setPdfUrl("");
  };

  // Flat one-row-per-bill listing — a student with two bills appears twice,
  // student-level values (ID, name, standard, dates, totals) repeated on each
  // row, never merged.
  const columns = [
    {
      header: "Sr. No.",
      render: (_, rowIndex) => (currentPage - 1) * itemsPerPage + rowIndex + 1,
    },
    { header: "Student ID", accessor: "studentId", cellClass: "font-medium" },
    { header: "Student Name", accessor: "studentName" },
    { header: "Standard", accessor: "standard" },
    {
      header: "Bill Sr. No.",
      render: (row) => row.billSrNo ?? "—",
    },
    {
      header: "Type",
      render: (row) => {
        if (!row.billType) return "—";
        const isGst = row.billType === "GST";
        return (
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              isGst ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
            }`}
          >
            {isGst ? "GST" : "NON-GST"}
          </span>
        );
      },
    },
    {
      header: "Invoice Date",
      render: (row) =>
        row.invoiceDate
          ? new Date(row.invoiceDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })
          : "—",
    },
    {
      header: "Invoice Number",
      render: (row) => row.invoiceNumber || "—",
    },
    {
      header: "HSN/SAC Code",
      render: (row) => row.billCode ?? "—",
    },
    {
      header: "Taxable Amount",
      render: (row) => (row.billAmount != null ? inr(row.billAmount) : "—"),
    },
    {
      header: "SGST %",
      render: (row) =>
        row.billSgstPercent != null ? `${row.billSgstPercent}%` : "—",
    },
    {
      header: "CGST %",
      render: (row) =>
        row.billCgstPercent != null ? `${row.billCgstPercent}%` : "—",
    },
    {
      header: "SGST Amount",
      render: (row) =>
        row.billSgstAmount != null ? inr(row.billSgstAmount) : "—",
    },
    {
      header: "CGST Amount",
      render: (row) =>
        row.billCgstAmount != null ? inr(row.billCgstAmount) : "—",
    },
    {
      header: "Invoice Amount",
      render: (row) =>
        row.billInvoiceAmount != null ? inr(row.billInvoiceAmount) : "—",
    },
    {
      header: "Total Amount",
      render: (row) => inr(row.totalAmount),
    },
    {
      header: "GST Receipt",
      render: (row) => (
        <button
          onClick={() => handleViewPdf(row)}
          disabled={loadingPdfId === row.studentId}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium transition ${
            loadingPdfId === row.studentId
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-primary text-white hover:bg-blue-700"
          }`}
        >
          <Download size={14} />
          {loadingPdfId === row.studentId ? "Loading..." : "View Receipt"}
        </button>
      ),
    },
  ];

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl text-center font-bold text-primary mb-6">
        GST Student Details
      </h1>

      {/* Filters */}
      <FilterPanel
        actions={
          <>
            {hasActiveFilters && (
              <Button variant="outline" onClick={clearFilters} className="w-full sm:w-auto">
                Clear Filters
              </Button>
            )}
            <Button
              variant="success"
              onClick={handleDownloadExcel}
              loading={downloadingExcel}
              startIcon={<Download size={16} />}
              className="w-full sm:w-auto"
            >
              Download Excel
            </Button>
          </>
        }
      >
        <FilterSearch
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Student name, ID or invoice no."
        />
        <CustomMultiSelect
          label="Standard"
          options={standardOptions}
          value={selectedStandard}
          onChange={withPageReset(setSelectedStandard)}
          placeholder="Select Standard"
        />
        <FilterSelect label="Type" value={billType} onChange={withPageReset(setBillType)} options={TYPE_OPTIONS} placeholder={null} />
        <FilterSelect label="Sort By" value={sortBy} onChange={withPageReset(setSortBy)} options={SORT_BY_OPTIONS} placeholder={null} />
        <FilterSelect label="Order" value={sortOrder} onChange={withPageReset(setSortOrder)} options={SORT_ORDER_OPTIONS} placeholder={null} />
        <DateRangeFilter
          from={dateFrom}
          to={dateTo}
          onFromChange={withPageReset(setDateFrom)}
          onToChange={withPageReset(setDateTo)}
        />
      </FilterPanel>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Students"
          value={summary.totalStudents.toLocaleString("en-IN")}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Total Amount"
          value={inr(summary.totalAmount)}
          icon={Banknote}
          color="green"
        />
        <StatCard
          title="Total GST Amount"
          value={inr(summary.totalGstAmount)}
          icon={Percent}
          color="indigo"
        />
        <StatCard
          title="Total Non-GST Amount"
          value={inr(summary.totalNonGstAmount)}
          icon={Percent}
          color="purple"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-700">
            Fully Paid Students
          </h2>
        </div>
        <DataTable
          columns={columns}
          data={rows}
          loading={loading}
          error={error}
          rowKey="rowKey"
          emptyMessage="No fully paid students found"
        />
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalCount}
        itemsPerPage={itemsPerPage}
        onPageChange={handlePageChange}
        onItemsPerPageChange={handleItemsPerPageChange}
      />

      <PdfViewerModal
        isOpen={showPdf}
        onClose={handleClosePdf}
        pdfUrl={pdfUrl}
        fileName={pdfFileName}
        title="GST Receipt PDF"
        subTitle={pdfSubTitle}
      />
    </div>
  );
}
