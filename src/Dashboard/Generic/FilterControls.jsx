import { Search } from "lucide-react";

// One look for the filter bars above the dashboard tables (same as Visiting / Registration / Payment).
export const FILTER_FIELD =
  "w-full px-3 h-[42px] text-sm border border-gray-300 rounded-lg bg-white text-gray-700 focus:ring-1 focus:ring-[#094D9E] focus:border-[#094D9E] outline-none transition disabled:bg-gray-100 disabled:cursor-not-allowed";

const labelCls = "block text-sm font-medium text-gray-700";

// Label row with an optional small action on the right (e.g. "Clear Dates")
export const FilterLabel = ({ label, htmlFor, action }) =>
  label || action ? (
    <div className="flex justify-between items-center mb-1 min-h-5">
      {label && (
        <label htmlFor={htmlFor} className={labelCls}>
          {label}
        </label>
      )}
      {action}
    </div>
  ) : null;

// White card with the filters in a responsive grid; `actions` go in a bar under the grid
export const FilterPanel = ({ children, actions, actionsClassName = "sm:justify-end", columns = 4, className = "" }) => (
  <div className={`bg-white p-4 md:p-5 rounded-xl border border-gray-200 shadow-sm mb-6 ${className}`}>
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 ${columns >= 3 ? "lg:grid-cols-3" : ""} ${columns >= 4 ? "xl:grid-cols-4" : ""} gap-4 items-start`}
    >
      {children}
    </div>
    {actions && (
      <div className={`mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row gap-2 sm:gap-4 ${actionsClassName}`}>{actions}</div>
    )}
  </div>
);

export const FilterSearch = ({ label = "Search", value, onChange, placeholder = "Search...", className = "" }) => (
  <div className={`w-full ${className}`}>
    <FilterLabel label={label} />
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${FILTER_FIELD} pl-9`}
      />
    </div>
  </div>
);

// Plain filter input (text / number / date). onChange gets the value, not the event.
export const FilterInput = ({ label, action, value, onChange, className = "", ...rest }) => (
  <div className={`w-full ${className}`}>
    <FilterLabel label={label} action={action} />
    <input value={value} onChange={(e) => onChange(e.target.value)} className={FILTER_FIELD} {...rest} />
  </div>
);

// Native single select. options: strings or { value, label }.
export const FilterSelect = ({ label, value, onChange, options = [], placeholder = "All", className = "", ...rest }) => (
  <div className={`w-full ${className}`}>
    <FilterLabel label={label} />
    <select value={value} onChange={(e) => onChange(e.target.value)} className={FILTER_FIELD} {...rest}>
      {placeholder !== null && <option value="">{placeholder}</option>}
      {options.map((o) => {
        const opt = typeof o === "object" ? o : { value: o, label: o };
        return (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        );
      })}
    </select>
  </div>
);

// From / To dates: each limits the other, optional max (e.g. today), "Clear Dates" when set.
// Renders two grid cells, so it drops straight into a FilterPanel.
export const DateRangeFilter = ({ from, to, onFromChange, onToChange, onClear, max, fromLabel = "From Date", toLabel = "To Date" }) => {
  const clear = () => {
    if (onClear) onClear();
    else {
      onFromChange("");
      onToChange("");
    }
  };
  return (
    <>
      <FilterInput type="date" label={fromLabel} value={from} onChange={onFromChange} max={to || max || undefined} />
      <FilterInput
        type="date"
        label={toLabel}
        value={to}
        onChange={onToChange}
        min={from || undefined}
        max={max || undefined}
        action={
          (from || to) && (
            <button
              type="button"
              onClick={clear}
              className="text-xs text-red-600 hover:text-red-800 font-medium hover:underline transition"
            >
              Clear Dates
            </button>
          )
        }
      />
    </>
  );
};
