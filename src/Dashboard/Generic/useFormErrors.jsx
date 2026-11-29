import { useCallback, useState } from "react";
import notify from "../../utils/notify";

// Inline field error, same look as the registration form
export const FieldError = ({ msg }) =>
  msg ? <p className="text-red-500 text-xs sm:text-sm mt-1">{msg}</p> : null;

// Field error state shared by the dashboard forms:
//   const { errors, inputCls, errAttr, clearError, showErrors, setErrors } = useFormErrors();
//   <input className={inputCls("studentName")} {...errAttr("studentName")} />
//   <FieldError msg={errors.studentName} />
// Base look of every dashboard form field (also used by FormControls.jsx)
export const FIELD_BASE =
  "w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 text-sm sm:text-base disabled:bg-gray-100 disabled:cursor-not-allowed";

export default function useFormErrors(baseCls = FIELD_BASE) {
  const [errors, setErrors] = useState({});

  const clearError = useCallback(
    (name) =>
      setErrors((prev) => {
        if (!prev[name]) return prev;
        const next = { ...prev };
        delete next[name];
        return next;
      }),
    [],
  );

  const inputCls = (name, extra = "") =>
    `${baseCls} ${errors[name] ? "border-red-500 focus:ring-red-300" : "focus:ring-blue-300"} ${extra}`;

  const errAttr = (name) => (errors[name] ? { "data-error": "true" } : {});

  // Show all errors, tell the user, and bring the first bad field into view
  const showErrors = (next, message = "Please correct the highlighted fields") => {
    setErrors(next);
    notify.error(message);
    setTimeout(() => {
      const first = document.querySelector("[data-error='true']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.focus?.({ preventScroll: true });
    }, 50);
  };

  return { errors, setErrors, clearError, inputCls, errAttr, showErrors };
}
