import { useState, useEffect, useContext } from "react";
import api from "../../Api";
import BulkHallTicketGenerator from "./BulkHallTicketGenerator";
import {
  FileSpreadsheet,
  FileText,
  RefreshCw,
  ArrowRightCircle,
  Plus,
  Save,
  X,
  SaveAll,
  Edit,
} from "lucide-react";
import { DashboardContext } from "../../Context/DashboardContext";
import { useToast } from "../../useToast";
import Button from "../Generic/Button";
import DataTable from "../Generic/DataTable";
import Pagination from "../Generic/Pagination";
import { Input, fieldCls } from "../Generic/FormControls";
import { FilterSearch, FilterSelect } from "../Generic/FilterControls";
import confirmDialog from "../Generic/ConfirmDialog";
import { readDownloadError } from "../../utils/downloadError";

// Small inputs used when a table row is edited in place
const cellInputCls = fieldCls(false, "py-1 min-w-24");

const SORT_OPTIONS = [
  { value: "centerName", label: "Centre Name" },
  { value: "centerId", label: "Centre ID" },
];

export default function AddCenter() {
  const { getExamCenter } = useContext(DashboardContext);
  const { successToast, errorToast, infoToast } = useToast();
  const [centers, setCenters] = useState([]);
  const [exams, setExams] = useState([]); // exams with hall tickets (10th, 12th): count columns
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    centerId: "",
    centerName: "",
    collegeName: "",
  });
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({
    centerId: "",
    centerName: "",
    collegeName: "",
  });
  const [submitLoader, setSubmitLoader] = useState(false);
  const [updateLoader, setUpdateLoader] = useState(null);

  const [showBulkGenerator, setShowBulkGenerator] = useState(false);
  const [selectedCenterId, setSelectedCenterId] = useState("");
  const [algoLoader, setAlgoLoader] = useState(null);
  const [excelLoader, setExcelLoader] = useState(null); // centerId, or "all" for the centre list

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const currentYear = new Date().getFullYear();

  const [examYear, setExamYear] = useState(currentYear);
  const [sortBy, setSortBy] = useState("centerName");

  const yearOptions = Array.from({ length: 5 }, (_, index) => ({
    value: currentYear - 2 + index,
    label: currentYear - 2 + index,
  }));

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchCenters();
  }, [currentPage, itemsPerPage, debouncedSearch, examYear, sortBy]);

  const fetchCenters = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get("/admin/getExamCentersDetails", {
        params: {
          page: currentPage,
          limit: itemsPerPage,
          search: debouncedSearch,
          examYear,
          sortBy,
        },
      });

      setCenters(response.data.data);
      setExams(response.data.exams || []);

      setCurrentPage(response.data.pagination.currentPage);
      setTotalPages(response.data.pagination.totalPages);
      setTotalCount(response.data.pagination.totalItems);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Centre ID is shown as 4 digits (0001); names must not be blank
  const centreError = ({ id, centerName, collegeName }) => {
    const n = Number(id);
    if (!Number.isInteger(n) || n < 1 || n > 9999) return "Centre ID must be a whole number from 1 to 9999";
    if (String(centerName || "").trim().length < 2) return "Enter the centre name";
    if (String(collegeName || "").trim().length < 2) return "Enter the college name";
    return "";
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = centreError({ id: formData.centerId, ...formData });
    if (problem) return errorToast(problem);
    setSubmitLoader(true);

    api
      .post("/admin/addCenter", {
        centerId: Number(formData.centerId),
        centerName: formData.centerName.trim(),
        collegeName: formData.collegeName.trim(),
      })
      .then(() => {
        successToast("Centre added!");
        fetchCenters();
        getExamCenter();
        setShowForm(false);
        setFormData({ centerId: "", centerName: "", collegeName: "" });
      })
      .catch((error) => {
        console.error("Error adding centre", error);
        errorToast(error.response?.data?.message || "Error adding centre");
      })
      .finally(() => setSubmitLoader(false));
  };

  const handleEdit = (center) => {
    setEditData({
      newcenterId: center.centerId,
      centerName: center.centerName,
      collegeName: center.collegeName,
    });
    setEditId(center.centerId);
  };

  const handleSaveEdit = (centerId) => {
    const problem = centreError({ id: editData.newcenterId, ...editData });
    if (problem) return errorToast(problem);
    setUpdateLoader(centerId);

    api
      .put(`/admin/editcapicity/${centerId}`, {
        ...editData,
        centerName: editData.centerName.trim(),
        collegeName: editData.collegeName.trim(),
      })
      .then(() => {
        successToast("Centre details updated!");
        setEditId(null);
        fetchCenters();
      })
      .catch((error) => {
        console.error("Error updating centre", error);

        const message =
          error.response?.data?.message || "Error updating centre";

        errorToast(message);
      })
      .finally(() => {
        setUpdateLoader(null);
      });
  };

  const handleResetSeatNumbers = async (centerId) => {
    const confirm = await confirmDialog({ title: "Reset seat numbers", variant: "danger", confirmText: "Reset", message: 
      "⚠️ This will completely reset and regenerate seat numbers for all students alphabetically.\n\n" +
        "Use this only if hall tickets are NOT yet distributed.\n\n" +
        "This action is IRREVERSIBLE.\n\nDo you want to continue?" });
    if (!confirm) return;

    try {
      setAlgoLoader(centerId);
      const res = await api.post("/admin/generateSeatNumbers/reset", {
        centerId,
      });
      infoToast(res.data.message || "Seat numbers regenerated successfully!");
    } catch (error) {
      console.error("Error in reset seat numbers", error);
      errorToast(
        error.response?.data?.message || "Error resetting seat numbers",
      );
    } finally {
      setAlgoLoader(null);
    }
  };

  // 🔹 Function for Algorithm 2 (Continue)
  const handleContinueSeatNumbers = async (centerId) => {
    const confirm = await confirmDialog({ title: "Continue seat numbers", variant: "warning", confirmText: "Continue", message: 
      "⚠️ This will assign seat numbers ONLY to newly added students, continuing from the last number.\n\n" +
        "Use this only if hall tickets are ALREADY distributed.\n\n" +
        "This action is IRREVERSIBLE.\n\nDo you want to continue?" });
    if (!confirm) return;

    try {
      setAlgoLoader(centerId);
      const res = await api.post("/admin/generateSeatNumbers/continue", {
        centerId,
      });
      infoToast(res.data.message || "Seat numbers continued successfully!");
    } catch (error) {
      console.error("Error in continue seat numbers", error);
      errorToast(
        error.response?.data?.message || "Error continuing seat numbers",
      );
    } finally {
      setAlgoLoader(null);
    }
  };

  const downloadExcel = async (loaderKey, path, params, fileName) => {
    try {
      setExcelLoader(loaderKey);
      const response = await api.get(path, { params, responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading Excel", error);
      errorToast((await readDownloadError(error)).message || "Error downloading Excel");
    } finally {
      setExcelLoader(null);
    }
  };

  // Hall ticket students of this centre, for the exam year selected in the filter
  const handleExcel = (center) => {
    if (!examYear) return errorToast("Select an exam year");
    downloadExcel(
      center.centerId,
      `/admin/examCenterStudentsExcel/${center.centerId}`,
      { examYear },
      `${center.centerId.toString().padStart(4, "0")}_${center.centerName.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, "_")}_${examYear}.xlsx`,
    );
  };

  // All centres (not only this page or search), with the selected exam year and sort order
  const handleCentresExcel = () =>
    downloadExcel(
      "all",
      "/admin/examCentersExcel",
      { examYear, sortBy },
      `Exam_Centres_${examYear || "All_Years"}.xlsx`,
    );

  const columns = [
    {
      header: "Sr. No.",
      render: (_, index) => (currentPage - 1) * itemsPerPage + index + 1,
    },
    {
      header: "Centre ID",
      render: (row) =>
        editId === row.centerId ? (
          <input
            type="number"
            value={editData.newcenterId}
            onChange={(e) =>
              setEditData({
                ...editData,
                newcenterId: e.target.value,
              })
            }
            className={cellInputCls}
          />
        ) : (
          row.centerId.toString().padStart(4, "0")
        ),
    },
    {
      header: "Centre Name",
      render: (row) =>
        editId === row.centerId ? (
          <input
            type="text"
            value={editData.centerName}
            onChange={(e) =>
              setEditData({
                ...editData,
                centerName: e.target.value,
              })
            }
            className={cellInputCls}
          />
        ) : (
          row.centerName
        ),
    },
    // Per exam (9th+10th counts in 10th, 11th+12th in 12th), same as the centres Excel
    ...[
      ["Student", "students"],
      ["HallTicket Student", "hallTickets"],
    ].flatMap(([label, key]) =>
      exams.map((exam) => ({
        header: `${exam.name} ${label}`,
        render: (row) => (
          <span className="font-semibold text-primary">
            {row.examCounts?.[exam.id]?.[key] ?? 0}
          </span>
        ),
      })),
    ),
    {
      header: "College Name",
      render: (row) =>
        editId === row.centerId ? (
          <input
            type="text"
            value={editData.collegeName}
            onChange={(e) =>
              setEditData({
                ...editData,
                collegeName: e.target.value,
              })
            }
            className={cellInputCls}
          />
        ) : (
          row.collegeName
        ),
    },
    {
      header: "Actions",
      render: (row) => (
        <div className="flex justify-center gap-2">
          {editId === row.centerId ? (
            <Button
              onClick={() => handleSaveEdit(row.centerId)}
              loading={updateLoader === row.centerId}
              variant="success"
              startIcon={<SaveAll size={16} />}
            >
              Save
            </Button>
          ) : (
            <>
              <Button
                variant="warning"
                onClick={() => handleEdit(row)}
                startIcon={<Edit size={16} />}
              >
                Edit
              </Button>

              <Button
                onClick={() => {
                  setSelectedCenterId(row.centerId);
                  setShowBulkGenerator(true);
                }}
                startIcon={<FileText size={16} />}
              >
                Tickets
              </Button>

              <Button
                variant="success"
                onClick={() => handleExcel(row)}
                loading={excelLoader === row.centerId}
                startIcon={<FileSpreadsheet size={16} />}
              >
                Excel
              </Button>

              <Button
                variant="danger"
                onClick={() => handleResetSeatNumbers(row.centerId)}
                loading={algoLoader === row.centerId}
                startIcon={<RefreshCw size={16} />}
              >
                Reset Algo
              </Button>

              <Button
                variant="success"
                onClick={() => handleContinueSeatNumbers(row.centerId)}
                loading={algoLoader === row.centerId}
                startIcon={<ArrowRightCircle size={16} />}
              >
                Continue Algo
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-2">
      <h1 className="text-3xl font-bold text-center text-primary mb-6">
        Exam Centre
      </h1>

      <div className="flex flex-wrap gap-2">
        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            startIcon={<Plus size={16} />}
          >
            Add Centre
          </Button>
        )}
        <Button
          variant="success"
          onClick={handleCentresExcel}
          loading={excelLoader === "all"}
          startIcon={<FileSpreadsheet size={16} />}
        >
          Download Excel
        </Button>
      </div>

      {showForm && (
        <div className="mt-4 bg-gray-100 md:p-6 p-2 shadow-custom">
          <h2 className="text-xl font-semibold mb-4 text-secondary">
            Add New Centre
          </h2>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label="Centre ID"
              type="number"
              name="centerId"
              min="1"
              max="9999"
              step="1"
              inputMode="numeric"
              value={formData.centerId}
              onChange={handleChange}
              required
            />
            <Input label="Centre Name" name="centerName" value={formData.centerName} onChange={handleChange} required />
            <Input label="College Name" name="collegeName" value={formData.collegeName} onChange={handleChange} required />
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                disabled={submitLoader}
                loading={submitLoader}
                startIcon={<Save size={16} />}
              >
                Submit
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowForm(false)}
                disabled={submitLoader}
                startIcon={<X size={16} />}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="mt-6 p-2 md:p-6 bg-white shadow-custom">
        <div className="overflow-x-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 px-2 md:px-4">
            <FilterSearch label="Search" value={search} onChange={setSearch} placeholder="Search Centre..." />
            <FilterSelect
              label="Exam Year"
              value={examYear}
              onChange={(value) => {
                setExamYear(value);
                setCurrentPage(1);
              }}
              placeholder="Select Exam Year"
              options={yearOptions}
            />
            <FilterSelect
              label="Sort By"
              value={sortBy}
              onChange={(value) => {
                setSortBy(value);
                setCurrentPage(1);
              }}
              placeholder={null}
              options={SORT_OPTIONS}
            />
          </div>
          <DataTable
            columns={columns}
            data={centers}
            loading={loading}
            error={error}
            rowKey="centerId"
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(value) => {
              setItemsPerPage(value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Modal for Ticket Generator */}
      {showBulkGenerator && (
        <BulkHallTicketGenerator
          centerId={selectedCenterId}
          onClose={() => setShowBulkGenerator(false)}
        />
      )}
    </div>
  );
}
