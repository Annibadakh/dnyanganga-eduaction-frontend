// Shared input rules. Same patterns as the backend (Backend/utils/userRules.js).
export const NAME_REGEX = /^[A-Za-z][A-Za-z .']{1,99}$/;
export const MOBILE_REGEX = /^[6-9]\d{9}$/;
export const PINCODE_REGEX = /^[1-9]\d{5}$/;
export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const NAME_MSG = "Use letters only (2–100 characters)";

// Names that never go into a PDF (visiting): English or Marathi (Devanagari) letters.
// \u0900-\u0963 + \u0970-\u097F = Devanagari letters and matras (not the digits or danda);
// \u200C / \u200D = zero-width joiners used in some Marathi spellings.
// Registration keeps NAME_REGEX (English only) because its PDFs can't print Marathi yet.
export const LOCAL_NAME_REGEX = /^[A-Za-z\u0900-\u0963\u0970-\u097F][A-Za-z\u0900-\u0963\u0970-\u097F\u200C\u200D .'-]{1,99}$/;
export const LOCAL_NAME_MSG = "Use English or Marathi letters only (2–100 characters)";
export const MOBILE_MSG = "Enter a valid 10-digit mobile number";

// Keep only digits, at most `max` of them (for mobile / pincode inputs)
export const digitsOnly = (value, max = 10) => String(value || "").replace(/\D/g, "").slice(0, max);

// Mobile number as typed or pasted → 10 digits ("+91 98765 43210" / "098765 43210" → "9876543210")
export const mobileDigits = (value) => {
  let d = String(value || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
};

// yyyy-mm-dd for today, in local time (for <input type="date" max=...>)
export const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

// Yup ValidationError → { field: firstMessage }
export const toErrorMap = (err) => {
  const errors = {};
  (err?.inner || []).forEach((e) => {
    if (e.path && !errors[e.path]) errors[e.path] = e.message;
  });
  return errors;
};

// Validate with a yup schema → {} when valid, else { field: message }
export const validateWith = async (schema, data, context) => {
  try {
    await schema.validate(data, { abortEarly: false, context });
    return {};
  } catch (err) {
    return toErrorMap(err);
  }
};

// Money entries (settlement / transaction edit) → message, or "" when fine
export const paymentEntryError = ({ amount, date, remark, customRemark }) => {
  const value = Number(amount);
  if (amount === "" || amount === null || !Number.isFinite(value) || value <= 0) return "Enter a valid amount.";
  if (!/^\d+(\.\d{1,2})?$/.test(String(amount).trim())) return "Amount can have at most 2 decimal places.";
  if (!date) return "Please select a payment date.";
  if (date > todayISO()) return "Payment date cannot be in the future.";
  if (!remark) return "Please select a remark.";
  if (remark === "Other" && String(customRemark || "").trim().length < 2) return "Enter the account name for Other.";
  return "";
};
