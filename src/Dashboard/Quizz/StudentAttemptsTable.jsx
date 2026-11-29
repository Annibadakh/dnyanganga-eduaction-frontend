import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  FileSpreadsheet,
  Eye,
  ListChecks,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import api from "../../Api";
import Button from "../Generic/Button";
import CustomSelect from "../Generic/CustomSelect";
import DataTable from "../Generic/DataTable";
import Pagination from "../Generic/Pagination";
import { useToast } from "../../useToast";
import notify from "../../utils/notify";
import confirmDialog from "../Generic/ConfirmDialog";

const STATUS_BADGE = {
  NOT_STARTED: "bg-gray-100 text-gray-600",
  STARTED: "bg-blue-100 text-blue-700",
  SUBMITTED: "bg-green-100 text-green-700",
  AUTO_SUBMITTED: "bg-yellow-100 text-yellow-700",
};

const StatusBadge = ({ status }) => (
  <span
    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
      STATUS_BADGE[status] || "bg-gray-100 text-gray-600"
    }`}
  >
    {status ? status.replace(/_/g, " ") : "NOT STARTED"}
  </span>
);

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "STARTED", label: "In Progress" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "AUTO_SUBMITTED", label: "Auto Submitted" },
];

const SORT_OPTIONS = [
  { value: "", label: "Sort By Marks" },
  { value: "desc", label: "Highest First" },
  { value: "asc", label: "Lowest First" },
];

const ATTEMPT_OPTIONS = [
  { value: "", label: "All Students" },
  { value: "true", label: "Attempted" },
  { value: "false", label: "Not Attempted" },
];

const StudentAttemptsTable = ({
  quizId,
  externalCounsellor,
  externalBranch,
}) => {
  const navigate = useNavigate();
  const { successToast, errorToast } = useToast();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [sortOrder, setSortOrder] = useState(SORT_OPTIONS[0]);
  const [selectedAttempt, setSelectedAttempt] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setCurrentPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await api.get(`/quiz/${quizId}/analytics/students`, {
        params: {
          page: currentPage,
          limit: itemsPerPage,
          search: search || undefined,
          branch: externalBranch?.value || undefined,
          counsellor: externalCounsellor?.value || undefined,
          status: selectedStatus?.value || undefined,
          sortOrder: sortOrder?.value || undefined,
          isAttempt: selectedAttempt?.value || undefined,
        },
      });

      setStudents(res.data.students);
      setTotalPages(res.data.totalPages);
      setTotalCount(res.data.totalCount);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load attempts");
    } finally {
      setLoading(false);
    }
  }, [
    quizId,
    currentPage,
    itemsPerPage,
    search,
    externalCounsellor,
    externalBranch,
    selectedAttempt,
    selectedStatus,
    sortOrder,
  ]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handlePageChange = (page) => setCurrentPage(page);

  const handleItemsPerPageChange = (limit) => {
    setItemsPerPage(limit);
    setCurrentPage(1);
  };

  const handleViewResult = (row) => {
    navigate(`../${quizId}/attempt/${row.studentQuizId}`);
  };

  const handleExportExcel = async () => {
    try {
      const res = await api.get(`/quiz/${quizId}/analytics/students/export`, {
        params: {
          search: search || undefined,
          branch: externalBranch?.value || undefined,
          counsellor: externalCounsellor?.value || undefined,
          status: selectedStatus?.value || undefined,
          sortOrder: sortOrder?.value || undefined,
          isAttempt: selectedAttempt?.value || undefined,
        },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `quiz_attempts_${quizId}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
      notify.error("Failed to export. Please try again.");
    }
  };

  const handleReschedule = async (row) => {
    const confirmMsg = `Reschedule quiz for ${row.studentName} (${row.studentId})?\nThis will delete their attempt so they can reattempt the quiz.`;
    if (!await confirmDialog({ title: "Reschedule quiz", variant: "warning", confirmText: "Reschedule", message: confirmMsg })) return;

    try {
      const res = await api.post(`/quiz/${quizId}/reschedule`, {
        studentId: row.studentId,
      });
      if (res.data.success) {
        successToast(
          "Quiz rescheduled successfully. Student can now reattempt.",
        );
        fetchStudents(); // refresh table
      } else {
        errorToast(res.data.message || "Failed to reschedule");
      }
    } catch (err) {
      errorToast(err.response?.data?.message || "Failed to reschedule");
    }
  };

  const columns = [
    {
      header: "Sr. No.",
      render: (_, index) => (currentPage - 1) * itemsPerPage + index + 1,
    },
    {
      header: "Student ID",
      accessor: "studentId",
    },
    {
      header: "Student Name",
      render: (row) => (
        <span className="font-medium text-gray-800">{row.studentName}</span>
      ),
    },
    {
      header: "Parent Number",
      render: (row) => (
        <span className="font-medium text-gray-800">{row.parentsNo}</span>
      ),
    },
    {
      header: "Student Number",
      render: (row) => (
        <span className="font-medium text-gray-800">{row.studentNo}</span>
      ),
    },
    {
      header: "Counsellor",
      render: (row) => (
        <span className="text-gray-600">{row.counsellor || "\u2014"}</span>
      ),
    },
    {
      header: "Branch",
      render: (row) => (
        <span className="text-gray-600">{row.branch || "\u2014"}</span>
      ),
    },
    {
      header: "Marks",
      render: (row) => (
        <span className="font-semibold">
          {row.isAttempt ? row.marks : "\u2014"}
        </span>
      ),
    },
    {
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: "Date",
      render: (row) =>
        row.isAttempt
          ? new Date(row.date).toLocaleDateString("en-GB")
          : "\u2014",
    },
    {
      header: "Action",
      render: (row) =>
        row.isAttempt ? (
          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleViewResult(row)}
              variant="secondary"
              startIcon={<Eye size={16} />}
            >
              View
            </Button>
            {(row.status === "SUBMITTED" ||
              row.status === "AUTO_SUBMITTED") && (
              <Button
                onClick={() => handleReschedule(row)}
                variant="warning"
                startIcon={<RotateCcw size={16} />}
                title="Reschedule - Delete attempt so student can reattempt"
              >
                Reschedule
              </Button>
            )}
          </div>
        ) : (
          "\u2014"
        ),
    },
  ];

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <ListChecks className="text-gray-600" size={20} />
          Attempts
        </h2>

        <div className="flex items-center gap-3">
          <Button
            onClick={handleExportExcel}
            variant="success"
            startIcon={<FileSpreadsheet size={16} />}
          >
            Export Excel
          </Button>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => e.preventDefault()}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4"
      >
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={16}
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or ID..."
            className="pl-9 pr-3 py-2 border rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        <div>
          <CustomSelect
            options={ATTEMPT_OPTIONS}
            value={selectedAttempt}
            onChange={setSelectedAttempt}
            isRequired={false}
            placeholder="Attempt Status"
          />
        </div>

        <div>
          <CustomSelect
            options={STATUS_OPTIONS}
            value={selectedStatus}
            onChange={setSelectedStatus}
            isRequired={false}
            placeholder="Status"
          />
        </div>

        <div>
          <CustomSelect
            options={SORT_OPTIONS}
            value={sortOrder}
            onChange={(val) => setSortOrder(val)}
            isRequired={false}
            placeholder="Sort by Marks"
          />
        </div>
      </form>

      <DataTable
        columns={columns}
        data={students}
        loading={loading}
        error={error}
        rowKey="studentId"
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalCount}
        itemsPerPage={itemsPerPage}
        onPageChange={handlePageChange}
        onItemsPerPageChange={handleItemsPerPageChange}
      />
    </div>
  );
};

export default StudentAttemptsTable;
