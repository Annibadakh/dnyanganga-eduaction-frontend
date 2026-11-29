import { forwardRef } from "react";
import { FIELD_BASE, FieldError } from "./useFormErrors";

// One look for every dashboard form control (same as the visiting / registration forms).
export { FIELD_BASE };

export const fieldCls = (error, extra = "") =>
  `${FIELD_BASE} ${error ? "border-red-500 focus:ring-red-300" : "focus:ring-blue-300"} ${extra}`;

const labelAboveCls = "block mb-1 text-sm font-medium text-gray-700";
// For forms that still write their own <label> (same look as FormField)
export const LABEL_CLS = labelAboveCls;

// Red star after the label of a required field: <label className={LABEL_CLS}>Name<RequiredMark /></label>
export const RequiredMark = () => (
  <span className="text-red-500 ml-0.5" aria-hidden="true">
    *
  </span>
);
const labelInlineCls = "min-w-fit md:text-[17px] text-md mr-2 text-gray-600";

// Label + control + error message.
//   inline = label on the left ("Due Date: [ ]"), otherwise above the control.
//   required = red star after the label; optional = grey "(optional)" after the label.
export const FormField = ({ label, htmlFor, inline = false, required = false, optional = false, error, hint, className = "", children }) => {
  const text = label && (
    <label htmlFor={htmlFor} className={inline ? labelInlineCls : labelAboveCls}>
      {label}
      {required && <RequiredMark />}
      {optional && <span className="text-gray-400 font-normal text-sm"> (optional)</span>}
      {inline && ":"}
    </label>
  );
  return (
    <div className={className} {...(error ? { "data-error": "true" } : {})}>
      {inline ? (
        <div className="w-full flex flex-row items-center gap-1">
          {text}
          {children}
        </div>
      ) : (
        <>
          {text}
          {children}
        </>
      )}
      {hint && !error && <p className="text-gray-500 text-xs mt-1">{hint}</p>}
      <FieldError msg={error} />
    </div>
  );
};

// Pull the wrapper props off, pass the rest to the control
const split = ({ label, inline, optional, required, hint, error, wrapperClassName, className = "", ...rest }) => ({
  wrap: { label, inline, required, optional, hint, error, className: wrapperClassName, htmlFor: rest.id },
  cls: fieldCls(error, className),
  rest: { ...rest, ...(required ? { "aria-required": true } : {}), ...(error ? { "aria-invalid": true } : {}) },
});

// <Input label="Amount" name="amount" value onChange error={errors.amount} />
export const Input = forwardRef((props, ref) => {
  const { wrap, cls, rest } = split(props);
  const isNumber = rest.type === "number";
  return (
    <FormField {...wrap}>
      <input
        ref={ref}
        className={cls}
        // stop the mouse wheel from changing numbers by accident
        {...(isNumber ? { onWheel: (e) => e.currentTarget.blur() } : {})}
        {...rest}
      />
    </FormField>
  );
});
Input.displayName = "Input";

// <Select label="Gender" placeholder="Select Gender" options={["Male","Female"]} ... />
// options: strings, or { value, label, disabled }
export const Select = forwardRef(({ options = [], placeholder, children, ...props }, ref) => {
  const { wrap, cls, rest } = split(props);
  return (
    <FormField {...wrap}>
      <select ref={ref} className={cls} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const opt = typeof o === "object" ? o : { value: o, label: o };
          return (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          );
        })}
        {children}
      </select>
    </FormField>
  );
});
Select.displayName = "Select";

export const Textarea = forwardRef((props, ref) => {
  const { wrap, cls, rest } = split(props);
  return (
    <FormField {...wrap}>
      <textarea ref={ref} rows={3} className={cls} {...rest} />
    </FormField>
  );
});
Textarea.displayName = "Textarea";

// Read-only value shown like a field ("Previous Year: [2024-25]")
export const ReadOnlyField = ({ label, value, inline = false, className = "" }) => (
  <FormField label={label} inline={inline} className={className}>
    <input
      type="text"
      value={value ?? "-"}
      className={`${FIELD_BASE} bg-gray-100`}
      disabled
      readOnly
    />
  </FormField>
);

// Titled card that groups fields in a responsive grid (1 column on phones)
export const FormSection = ({ title, columns = 2, className = "", children }) => (
  <div className={`mb-4 sm:mb-6 w-full border rounded-lg shadow-sm p-2 sm:p-4 lg:p-6 ${className}`}>
    {title && <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-tertiary">{title}</h3>}
    <div className={`grid grid-cols-1 ${columns === 3 ? "md:grid-cols-2 lg:grid-cols-3" : columns === 2 ? "lg:grid-cols-2" : ""} gap-3 sm:gap-4 w-full`}>
      {children}
    </div>
  </div>
);
