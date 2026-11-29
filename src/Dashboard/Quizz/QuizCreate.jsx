import { useEffect, useState } from "react";
import api from "../../Api";
import CustomSelect from "../Generic/CustomSelect";
import CustomMultiSelect from "../Generic/CustomMultiSelect";
import Button from "../Generic/Button";
import { useNavigate } from "react-router-dom";
import notify from "../../utils/notify";
import useFormErrors, { FieldError } from "../Generic/useFormErrors";
import { LABEL_CLS, RequiredMark } from "../Generic/FormControls";
import { todayISO } from "../../utils/validators";
import { validateQuiz } from "./quizValidation";

const QuizCreate = () => {
  const navigate = useNavigate();

  // ---------------- STATE ----------------
  const [title, setTitle] = useState("");
  const [selectionType, setSelectionType] = useState("DYNAMIC");
  const [standards, setStandards] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [selectedStandard, setSelectedStandard] = useState(null);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [chapterData, setChapterData] = useState([]);
  const [marksPerQue, setMarksPerQue] = useState(1);
  const [duration, setDuration] = useState(60);
  const [quizDate, setQuizDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { errors, clearError, inputCls: fieldCls, errAttr, showErrors } = useFormErrors();
  // setter that also clears that field's error
  const edit = (name, setter) => (value) => {
    clearError(name);
    setter(value);
  };

  // ---------------- FETCH ----------------
  const fetchStandards = async () => {
    const res = await api.get("/simple/standards");
    setStandards(
      res.data.data.map((std) => ({ label: std.normalizeName, value: std.id })),
    );
  };

  const fetchSubjects = async (standardId) => {
    const res = await api.get(`/simple/standards/${standardId}/subjects`);
    setSubjects(
      res.data.data.subjects.map((sub) => ({
        label: sub.subjectName,
        value: sub.subjectCode,
      })),
    );
  };

  const fetchChapters = async (subjectIds) => {
    const res = await api.get("/question-bank/chapter/by-subjects", {
      params: { subjectIds: subjectIds.join(","), standardId: selectedStandard?.value },
    });
    const all = res.data?.data || [];
    setChapters(all);
    setChapterData(
      all.map((ch) => ({
        chapterId: ch.id,
        name: ch.name,
        queCount: 0,
        // active questions usable in a quiz (quiz only / both)
        available: Number(ch.questionCount) || 0,
      })),
    );
  };

  // ---------------- EFFECTS ----------------
  useEffect(() => {
    fetchStandards();
  }, []);

  useEffect(() => {
    if (selectedStandard) {
      fetchSubjects(selectedStandard.value);
      setSelectedSubjects([]);
      setChapters([]);
      setChapterData([]); // counts belong to the old standard's chapters
    }
  }, [selectedStandard]);

  useEffect(() => {
    if (selectedSubjects.length > 0) {
      fetchChapters(selectedSubjects.map((s) => s.value));
    } else {
      setChapters([]);
      setChapterData([]);
    }
  }, [selectedSubjects]);

  // ---------------- HELPERS ----------------
  const updateCount = (chapterId, value) => {
    clearError("totalQuestions");
    setChapterData((prev) =>
      prev.map((ch) =>
        ch.chapterId === chapterId
          ? {
              ...ch,
              // never ask for more questions than the chapter has for quizzes
              queCount: Math.min(Math.max(Number(value) || 0, 0), ch.available),
            }
          : ch,
      ),
    );
  };

  const totalQuestions = chapterData.reduce((sum, ch) => sum + ch.queCount, 0);
  const totalMarks = totalQuestions * marksPerQue;

  // ---------------- SUBMIT ----------------
  const handleSubmit = async () => {
    const found = await validateQuiz({
      title,
      standard: selectedStandard,
      subjects: selectedSubjects,
      totalQuestions,
      marksPerQue,
      duration,
      quizDate,
      startTime,
      endTime,
    });
    if (Object.keys(found).length) return showErrors(found);
    try {
      setSubmitting(true);
      const payload = {
        title,
        standardId: selectedStandard.value,
        selectionType,
        marksPerQue: Number(marksPerQue),
        duration: Number(duration),
        quizDate,
        startTime,
        endTime,
        totalMarks,
        totalQuestions,
        chapters: chapterData.filter((c) => c.queCount > 0),
      };
      await api.post("/quiz", payload);
      notify.success("Quiz Created ✅");
      navigate("../");
    } catch (err) {
      console.error(err);
      notify.error(err.response?.data?.message || "Error creating quiz");
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = fieldCls();
  const labelCls = LABEL_CLS;

  return (
    <div className="p-2 container mx-auto">
      {/* ── Page Title ── */}
      <h1 className="text-3xl text-center font-bold text-primary mb-6">
        Create Quiz
      </h1>

      {/* ── Section: Basic Info ── */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 mb-5">
        <h2 className="text-base font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">
          Basic Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Title */}
          <div className="md:col-span-2">
            <label className={labelCls}>Quiz Title<RequiredMark /></label>
            <input
              type="text"
              placeholder="Enter quiz title"
              value={title}
              maxLength={150}
              onChange={(e) => edit("title", setTitle)(e.target.value)}
              className={fieldCls("title")}
              {...errAttr("title")}
            />
            <FieldError msg={errors.title} />
          </div>

          {/* Standard */}
          <div>
            <label className={labelCls}>Standard<RequiredMark /></label>
            <CustomSelect
              options={standards}
              value={selectedStandard}
              onChange={edit("standard", setSelectedStandard)}
              placeholder="Select Standard"
              isRequired={true}
            />
            <div {...errAttr("standard")}><FieldError msg={errors.standard} /></div>
          </div>

          {/* Selection Type */}
          <div>
            <label className={labelCls}>Selection Type<RequiredMark /></label>
            <select
              value={selectionType}
              onChange={(e) => setSelectionType(e.target.value)}
              className={inputCls}
              required
            >
              <option value="DYNAMIC">Dynamic</option>
              <option value="FIXED">Fixed</option>
            </select>
          </div>

          {/* Subjects */}
          <div className="md:col-span-2">
            <CustomMultiSelect
              label="Subjects"
              options={subjects}
              value={selectedSubjects}
              onChange={edit("subjects", setSelectedSubjects)}
              placeholder="Select Subjects"
              isRequired={true}
              error={!!errors.subjects}
            />
            <div {...errAttr("subjects")}><FieldError msg={errors.subjects} /></div>
          </div>
        </div>
      </div>

      {/* ── Section: Chapter Question Count ── */}
      {chapters.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 mb-5">
          <h2 className="text-base font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">
            Questions per Chapter
          </h2>

          <div className="divide-y divide-gray-100">
            {chapterData.map((ch) => (
              <div
                key={ch.chapterId}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <span className="text-sm text-gray-700">{ch.name}</span>
                  <p
                    className={`text-xs ${ch.available === 0 ? "text-red-500" : "text-gray-400"}`}
                  >
                    {ch.available} quiz question
                    {ch.available !== 1 ? "s" : ""} available
                  </p>
                </div>
                <input
                  type="number"
                  min="0"
                  max={ch.available}
                  disabled={ch.available === 0}
                  value={ch.queCount}
                  onChange={(e) => updateCount(ch.chapterId, e.target.value)}
                  className="w-24 p-2 border border-gray-300 rounded-lg text-sm text-center
                             focus:outline-none focus:ring-2 focus:ring-blue-300 transition"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Section: Quiz Configuration ── */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 mb-5">
        <h2 className="text-base font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-100">
          Quiz Configuration
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Marks per Question<RequiredMark /></label>
            <input
              type="number"
              value={marksPerQue}
              onChange={(e) => edit("marksPerQue", setMarksPerQue)(e.target.value)}
              placeholder="e.g. 1"
              className={fieldCls("marksPerQue")}
              {...errAttr("marksPerQue")}
              min="0.5" step="0.5" inputMode="decimal" onWheel={(e) => e.target.blur()}
            />
            <FieldError msg={errors.marksPerQue} />
          </div>

          <div>
            <label className={labelCls}>Duration (minutes)<RequiredMark /></label>
            <input
              type="number"
              value={duration}
              onChange={(e) => edit("duration", setDuration)(e.target.value)}
              placeholder="e.g. 60"
              className={fieldCls("duration")}
              {...errAttr("duration")}
              min="1" step="1" inputMode="numeric" onWheel={(e) => e.target.blur()}
            />
            <FieldError msg={errors.duration} />
          </div>

          <div>
            <label className={labelCls}>Quiz Date<RequiredMark /></label>
            <input
              type="date"
              value={quizDate}
              onChange={(e) => edit("quizDate", setQuizDate)(e.target.value)}
              className={fieldCls("quizDate")}
              {...errAttr("quizDate")}
              min={todayISO()}
            />
            <FieldError msg={errors.quizDate} />
          </div>

          <div>
            <label className={labelCls}>Start Time<RequiredMark /></label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => edit("startTime", setStartTime)(e.target.value)}
              className={fieldCls("startTime")}
              {...errAttr("startTime")}
            />
            <FieldError msg={errors.startTime} />
          </div>

          <div>
            <label className={labelCls}>End Time<RequiredMark /></label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => edit("endTime", setEndTime)(e.target.value)}
              className={fieldCls("endTime")}
              {...errAttr("endTime")}
            />
            <FieldError msg={errors.endTime} />
          </div>
        </div>
      </div>

      {/* ── Summary ── */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4">
          <p className="text-xs text-blue-500 font-semibold uppercase tracking-wide mb-1">
            Total Questions
          </p>
          <p className="text-3xl font-bold text-blue-700">{totalQuestions}</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-xl px-5 py-4">
          <p className="text-xs text-green-500 font-semibold uppercase tracking-wide mb-1">
            Total Marks
          </p>
          <p className="text-3xl font-bold text-green-700">{totalMarks}</p>
        </div>
      </div>

      {errors.totalQuestions && (
        <div className="mb-4" {...errAttr("totalQuestions")}>
          <FieldError msg={errors.totalQuestions} />
        </div>
      )}

      {/* ── Submit ── */}
      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => navigate("../")}
          className="px-5 py-2 rounded-lg text-sm font-semibold text-gray-600 border border-gray-300
                     hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <Button variant="success" loading={submitting} onClick={handleSubmit}>
          Create Quiz
        </Button>
      </div>
    </div>
  );
};

export default QuizCreate;
