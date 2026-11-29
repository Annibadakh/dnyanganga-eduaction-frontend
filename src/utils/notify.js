import { toast } from "react-toastify";

// One place for user messages (replaces browser alert()).
// Errors stay on screen longer than the 1.5s default so they can be read.
const notify = {
  success: (msg) => toast.success(msg),
  info: (msg) => toast.info(msg),
  warn: (msg) => toast.warn(msg, { autoClose: 4000 }),
  error: (msg) => toast.error(msg, { autoClose: 4000 }),
};

// Server message when there is one, otherwise the fallback text.
export const apiError = (err, fallback) => err?.response?.data?.message || fallback;

export default notify;
