import { useEffect } from "react";
import { createRoot } from "react-dom/client";

const HEADER = {
  primary: "bg-primary",
  danger: "bg-red-500",
  warning: "bg-yellow-600",
};
const CONFIRM_BTN = {
  primary: "bg-primary hover:bg-blue-700",
  danger: "bg-red-500 hover:bg-red-600",
  warning: "bg-yellow-600 hover:bg-yellow-700",
};

const ConfirmDialog = ({ title, message, confirmText, cancelText, variant, onDone }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onDone(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4"
      onClick={() => onDone(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="bg-white rounded-lg max-w-md w-full shadow-custom max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`${HEADER[variant] || HEADER.primary} text-white p-4 rounded-t-lg`}>
          <h2 className="text-xl font-bold">{title}</h2>
        </div>
        <div className="p-6">
          <p className="text-gray-700 mb-6 whitespace-pre-line">{message}</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => onDone(false)}
              className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              {cancelText}
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => onDone(true)}
              className={`flex-1 text-white px-4 py-2 rounded-lg transition-colors ${CONFIRM_BTN[variant] || CONFIRM_BTN.primary}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Promise-based replacement for window.confirm():
//   if (!(await confirmDialog({ message: "Delete this?", variant: "danger" }))) return;
export const confirmDialog = ({
  title = "Please confirm",
  message = "",
  confirmText = "Yes, continue",
  cancelText = "Cancel",
  variant = "primary",
} = {}) =>
  new Promise((resolve) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    const onDone = (result) => {
      root.unmount();
      host.remove();
      resolve(result);
    };
    root.render(
      <ConfirmDialog
        title={title}
        message={message}
        confirmText={confirmText}
        cancelText={cancelText}
        variant={variant}
        onDone={onDone}
      />,
    );
  });

export default confirmDialog;
