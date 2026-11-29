import * as yup from "yup";
import { todayISO, validateWith } from "../../utils/validators";

const toMinutes = (t) => {
  const [h, m] = String(t || "").split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};
const num = (label) =>
  yup
    .number()
    .transform((v, orig) => (orig === "" || orig === null ? undefined : v))
    .typeError(`Enter a valid ${label}`)
    .required(`${label[0].toUpperCase()}${label.slice(1)} is required`);

const quizSchema = yup.object({
  title: yup.string().trim().required("Quiz title is required").min(3, "Title is too short").max(150, "At most 150 characters"),
  standard: yup.mixed().nullable().test("required", "Please select standard", (v) => !!v),
  subjects: yup.array().min(1, "Select at least one subject"),
  totalQuestions: yup.number().min(1, "Add at least one question from a chapter"),
  marksPerQue: num("marks per question")
    .positive("Marks must be more than 0")
    .max(100, "Marks per question cannot be more than 100"),
  duration: num("duration")
    .integer("Duration must be whole minutes")
    .min(1, "Duration must be at least 1 minute")
    .max(600, "Duration cannot be more than 600 minutes"),
  quizDate: yup
    .string()
    .required("Quiz date is required")
    .test("not-past", "Quiz date cannot be in the past", (v) => !v || v >= todayISO()),
  startTime: yup.string().required("Start time is required"),
  endTime: yup
    .string()
    .required("End time is required")
    .test("after-start", "End time must be after start time", function (v) {
      const s = toMinutes(this.parent.startTime);
      const e = toMinutes(v);
      return s === null || e === null || e > s;
    })
    .test("fits-duration", "", function (v) {
      const s = toMinutes(this.parent.startTime);
      const e = toMinutes(v);
      const d = Number(this.parent.duration);
      if (s === null || e === null || e <= s || !d) return true;
      return e - s >= d
        ? true
        : this.createError({ message: `The quiz window (${e - s} min) is shorter than the duration (${d} min)` });
    })
    .test("not-over", "This end time has already passed today", function (v) {
      const e = toMinutes(v);
      if (this.parent.quizDate !== todayISO() || e === null) return true;
      const now = new Date();
      return e > now.getHours() * 60 + now.getMinutes();
    }),
});

export const validateQuiz = (data) => validateWith(quizSchema, data);
