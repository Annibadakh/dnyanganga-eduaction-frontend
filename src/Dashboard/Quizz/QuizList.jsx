import { useEffect, useState } from "react";
import api from "../../Api";
import { useAuth } from "../../Context/AuthContext";
import DataTable from "../Generic/DataTable";
import Button from "../Generic/Button";
import CustomSelect from "../Generic/CustomSelect";
import Pagination from "../Generic/Pagination";
import { FilterPanel } from "../Generic/FilterControls";
import { useNavigate } from "react-router-dom";
import notify from "../../utils/notify";
import confirmDialog from "../Generic/ConfirmDialog";

const QuizList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(false);

  const [standards, setStandards] = useState([]);
  const [selectedStandard, setSelectedStandard] = useState(null);
  // The server returns every quiz; the table is paged here
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [demoStandard, setDemoStandard] = useState(null);

  const handleAnalytics = (quiz) => {
    navigate(`./${quiz.id}/analytics`);
  };

  // ---------------- FETCH STANDARDS ----------------
  const fetchStandards = async () => {
    try {
      const res = await api.get("/simple/standards");

      const options = res.data.data.map((std) => ({
        label: std.normalizeName,
        value: std.id,
      }));

      setStandards(options);
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- FETCH QUIZZES ----------------
  const fetchQuizzes = async () => {
    setLoading(true);

    try {
      const res = await api.get("/quiz", {
        params: {
          standardId: selectedStandard?.value,
        },
      });
      // console.log(res);
      setQuizzes(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStandards();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    fetchQuizzes();
  }, [selectedStandard]);

  const totalPages = Math.max(1, Math.ceil(quizzes.length / itemsPerPage));
  // stay on a real page when the list shrinks (e.g. after a delete)
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);
  const pageRows = quizzes.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // ---------------- TABLE ----------------
  const columns = [
    {
      header: "Sr No",
      render: (_, index) => (currentPage - 1) * itemsPerPage + index + 1,
    },
    {
      header: "Title",
      accessor: "title",
    },
    {
      header: "Standard",
      render: (row) => row.Standard?.name || "-",
    },
    {
      header: "Total Marks",
      accessor: "totalMarks",
    },
    {
      header: "Duration (min)",
      accessor: "duration",
    },
    {
      header: "Date",
      accessor: "quizDate",
    },
    {
      header: "Status",
      render: (row) => (
        <span
          className={`font-semibold ${
            row.status === "SCHEDULED"
              ? "text-blue-500"
              : row.status === "STARTED"
                ? "text-green-500"
                : row.status === "ENDED"
                  ? "text-gray-500"
                  : "text-yellow-500"
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: "Action",
      render: (row) => (
        <div className="flex gap-2">
          <Button onClick={() => handleView(row)}>View</Button>
          {user.role === "admin" && (
            <Button variant="primary" onClick={() => handleEdit(row)}>
              Edit
            </Button>
          )}
          {user.role === "admin" && (
            <Button variant="danger" onClick={() => handleDelete(row)}>
              Delete
            </Button>
          )}
          <Button variant="secondary" onClick={() => handleAnalytics(row)}>
            Stats
          </Button>
        </div>
      ),
    },
  ];

  const handleView = (quiz) => {
    navigate(`${quiz.id}`);
  };

  const handleEdit = () => {
    // console.log("Edit Quiz:", quiz);
  };

  const handleDelete = async (quiz) => {
    if (!await confirmDialog({ title: "Delete quiz", variant: "danger", confirmText: "Delete", message: `Delete quiz "${quiz.title}"?` })) return;

    try {
      await api.delete(`/quiz/${quiz.id}`);
      fetchQuizzes();
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to delete quiz");
    }
  };

  return (
    <div className="p-4 container mx-auto">
      <h1 className="text-3xl font-bold text-primary text-center mb-6">
        Quiz Management
      </h1>

      {/* ---------------- FILTER ---------------- */}
      <FilterPanel
        columns={3}
        actions={
          user.role === "admin" && (
            <Button variant="success" onClick={() => navigate("create")} className="w-full sm:w-auto">
              + Create Quiz
            </Button>
          )
        }
      >
        <CustomSelect
          label="Standard"
          options={standards}
          value={selectedStandard}
          onChange={setSelectedStandard}
          isRequired={false}
          placeholder="All Standards"
        />
      </FilterPanel>

      {/* ---------------- DEMO QUIZ ---------------- */}
      <div className="flex flex-wrap flex-col sm:flex-row items-start sm:items-center gap-3 mb-6 p-4 bg-gray-50 border border-gray-200 rounded-xl">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-700">
            Practice Demo Quiz
          </p>
          <p className="text-xs text-gray-400">
            20 random questions, 30 min timer. No results saved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <CustomSelect
            options={standards}
            value={demoStandard}
            onChange={setDemoStandard}
            placeholder="Select Standard"
            className="sm:w-auto min-w-52"
          />
          <Button
            variant="primary"
            disabled={!demoStandard}
            onClick={() =>
              navigate(`demo/play?standardId=${demoStandard.value}`)
            }
          >
            Start Demo
          </Button>
        </div>
      </div>

      {/* ---------------- TABLE ---------------- */}
      <DataTable columns={columns} data={pageRows} loading={loading} rowKey="id" emptyMessage="No quizzes found" />
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={quizzes.length}
        itemsPerPage={itemsPerPage}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={(n) => {
          setItemsPerPage(n);
          setCurrentPage(1);
        }}
      />
    </div>
  );
};

export default QuizList;
