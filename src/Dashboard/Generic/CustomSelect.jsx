import React from "react";
import Select from "react-select";
import { selectPortalProps, selectStyles } from "./selectStyles";
import { RequiredMark } from "./FormControls";

const CustomSelect = ({
  label,
  options = [],
  value,
  onChange,
  placeholder = "Select...",
  isMulti = false,
  isDisabled = false,
  isClearable = true,
  isSearchable = true,
  isRequired = true,
  error = false,
  className = "",
  labelClassName = "",
}) => {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          className={`block text-sm font-medium text-gray-700 mb-1 ${labelClassName}`}
        >
          {label}
          {isRequired && <RequiredMark />}
        </label>
      )}

      <Select
        options={options}
        value={value}
        onChange={onChange}
        required={isRequired}
        isMulti={isMulti}
        isDisabled={isDisabled}
        isClearable={isClearable}
        isSearchable={isSearchable}
        placeholder={placeholder}
        styles={selectStyles(error)}
        {...selectPortalProps}
        className="text-sm w-full min-w-0"
      />
    </div>
  );
};

export default CustomSelect;
