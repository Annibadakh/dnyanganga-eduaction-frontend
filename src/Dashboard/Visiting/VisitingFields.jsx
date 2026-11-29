import { branchLabel } from "../../utils/useStandards";
import { mobileDigits } from "../../utils/validators";
import { FormSection, Input, ReadOnlyField, Select } from "../Generic/FormControls";

// Next form state after a field change (shared by the create and edit forms)
export const nextVisitingData = (prev, name, rawValue, standards) => {
  if (name === "standard") {
    // Previous year comes from the standard; medium / group is picked again
    const std = standards.find((s) => s.name === rawValue);
    return { ...prev, standard: rawValue, branch: "", previousYear: std?.previousYear || "" };
  }
  if (name === "studentNo" || name === "parentsNo") {
    const next = { ...prev, [name]: mobileDigits(rawValue) };
    // The notification number must stay one of the two numbers
    if (prev.notificationNo && prev.notificationNo !== next.studentNo && prev.notificationNo !== next.parentsNo) {
      next.notificationNo = "";
    }
    return next;
  }
  return { ...prev, [name]: rawValue };
};

// All visiting form fields with inline errors. The parent owns state and submit.
const VisitingFields = ({ formData, onChange, standards, selectedStd, branchOptions, errors }) => {
  const field = (name) => ({ name, value: formData[name], onChange, error: errors[name] });
  const sameNumbers = formData.studentNo && formData.studentNo === formData.parentsNo;
  const phone = { type: "tel", inputMode: "numeric", autoComplete: "off" };

  const notificationOptions = sameNumbers
    ? [{ value: formData.studentNo, label: `Student / Parent Mobile No. (${formData.studentNo})` }]
    : [
        formData.studentNo && { value: formData.studentNo, label: `Student Mobile No. (${formData.studentNo})` },
        formData.parentsNo && { value: formData.parentsNo, label: `Parent Mobile No. (${formData.parentsNo})` },
      ].filter(Boolean);

  return (
    <>
      <FormSection title="Student Personal Details">
        <Input label="Student Name" required placeholder="Enter Student Name" maxLength={100} {...field("studentName")} />
        <Select label="Gender" required placeholder="Select Gender" options={["Male", "Female"]} {...field("gender")} />
        <Input label="Address" required placeholder="Enter Address" maxLength={250} {...field("address")} />
      </FormSection>

      <FormSection title="Student Educational Details">
        <Select
          label="Standard"
          required
          placeholder="Select Standard"
          options={standards.map((std) => std.name)}
          {...field("standard")}
        />
        {/* Auto-filled from the standard */}
        <ReadOnlyField label="Previous Year" inline={false} value={formData.previousYear || ""} />
        {selectedStd ? (
          <Select label={branchLabel(selectedStd)} required placeholder={`Select ${branchLabel(selectedStd)}`} options={branchOptions} {...field("branch")} />
        ) : (
          <Input label="Medium / Group" required placeholder="Select standard first" disabled {...field("branch")} />
        )}
        <Input
          type="number"
          inputMode="decimal"
          label="Previous Year Percentage"
          required
          placeholder="Enter Previous Year Percentage"
          min="0"
          max="100"
          step="0.01"
          {...field("previousYearPercent")}
        />
        <Input
          label="School / College Name"
          required
          placeholder="Enter School/College Name"
          maxLength={200}
          wrapperClassName="lg:col-span-2"
          {...field("schoolCollege")}
        />
      </FormSection>

      <FormSection title="Student Contact Details">
        <Input label="Student Mobile No." required placeholder="Enter Student Mobile No." {...phone} {...field("studentNo")} />
        <Input label="Parent Mobile No." required placeholder="Enter Parent Mobile No." {...phone} {...field("parentsNo")} />
        <Select label="Notification No." required placeholder="Select Notification No." options={notificationOptions} {...field("notificationNo")} />
      </FormSection>

      <FormSection title="Additional Details">
        <Select label="Demo Given?" required placeholder="Select" options={["YES", "NO"]} {...field("demoGiven")} />
        <Input
          label="Reason For Not Taking Admission"
          required
          placeholder="Enter reason"
          maxLength={500}
          wrapperClassName="lg:col-span-2"
          {...field("reason")}
        />
      </FormSection>
    </>
  );
};

export default VisitingFields;
