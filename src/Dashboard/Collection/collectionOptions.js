// Options shared by the collection pages (settle form, edit modal, admin filters)
export const REMARK_OPTIONS = [
  "Dnyanganga Axis Bank",
  "Dnyanganga Yes Bank",
  "Amol Sir Personal",
  "Sagar Sir Personal",
];

// Settle / edit forms: the fixed accounts plus "Other" (custom account name)
export const REMARK_FORM_OPTIONS = [...REMARK_OPTIONS.map((r) => ({ value: r, label: r })), { value: "Other", label: "Other Account" }];

// Admin filter: "Other" matches every custom account
export const REMARK_FILTER_OPTIONS = [...REMARK_OPTIONS, "Other"];

export const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];
