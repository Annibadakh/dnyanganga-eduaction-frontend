import { useState, useEffect } from "react";
import api from "../../Api";
import notify from "../../utils/notify";
import useStandards from "../../utils/useStandards";
import useFormErrors from "../Generic/useFormErrors";
import VisitingFields, { nextVisitingData } from "./VisitingFields";
import { validateVisiting } from "./visitingValidation";

const FIELDS = [
  "studentName",
  "gender",
  "address",
  "standard",
  "previousYear",
  "branch",
  "schoolCollege",
  "previousYearPercent",
  "studentNo",
  "parentsNo",
  "notificationNo",
  "demoGiven",
  "reason",
];

const fromVisit = (visit) =>
  Object.fromEntries(FIELDS.map((f) => [f, visit?.[f] ?? ""])); // ?? keeps a 0 percentage

const VisitingFormEdit = ({ visitData, onClose, onUpdate }) => {
  const { standards: activeStandards } = useStandards();
  const { errors, setErrors, clearError, showErrors } = useFormErrors();

  const [formData, setFormData] = useState(() => fromVisit(visitData));
  const [loading, setLoading] = useState(false);

  // Populate form with existing data
  useEffect(() => {
    if (visitData) {
      setFormData(fromVisit(visitData));
      setErrors({});
    }
  }, [visitData, setErrors]);

  // A visit saved under a standard that is now inactive keeps its own value as an option
  const standards =
    visitData?.standard && !activeStandards.some((s) => s.name === visitData.standard)
      ? [
          ...activeStandards,
          {
            id: `old-${visitData.standard}`,
            name: visitData.standard,
            previousYear: visitData.previousYear || "",
            branches: visitData.branch ? [visitData.branch] : [],
          },
        ]
      : activeStandards;
  const selectedStd = standards.find((s) => s.name === formData.standard);
  // Keep the saved medium / group selectable even if it was removed from the standard
  const branchOptions =
    selectedStd && formData.branch && !selectedStd.branches.includes(formData.branch)
      ? [...selectedStd.branches, formData.branch]
      : selectedStd?.branches || [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    clearError(name);
    if (name === "standard") clearError("branch");
    setFormData((prev) => nextVisitingData(prev, name, value, standards));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = await validateVisiting(formData);
    if (Object.keys(found).length) return showErrors(found);

    setLoading(true);
    try {
      const response = await api.put(`/counsellor/visiting/${visitData.id}`, formData);
      notify.success(response.data.message || "Visit updated successfully!");
      onUpdate();
      onClose();
    } catch (error) {
      notify.error(error.response?.data?.message || "Error updating form.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-lg w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-primary text-white px-4 sm:px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl sm:text-2xl font-bold">Edit Student Visit</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-white hover:text-gray-200 text-3xl font-bold"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-2 sm:p-4 lg:p-6 space-y-4 sm:space-y-6">
          <VisitingFields
            formData={formData}
            onChange={handleChange}
            standards={standards}
            selectedStd={selectedStd}
            branchOptions={branchOptions}
            errors={errors}
          />

          <div className="flex justify-end gap-4">
            <button type="button" onClick={onClose} className="px-6 py-3 bg-gray-300 rounded">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-primary text-white rounded disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Visit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VisitingFormEdit;
