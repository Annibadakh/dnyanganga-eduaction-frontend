import { useState } from "react";
import api from "../../Api";
import { useNavigate } from "react-router-dom";
import notify from "../../utils/notify";
import useStandards from "../../utils/useStandards";
import useFormErrors from "../Generic/useFormErrors";
import VisitingFields, { nextVisitingData } from "./VisitingFields";
import { validateVisiting } from "./visitingValidation";

const EMPTY = {
  studentName: "",
  gender: "",
  address: "",
  standard: "",
  previousYear: "",
  branch: "",
  schoolCollege: "",
  previousYearPercent: "",
  studentNo: "",
  parentsNo: "",
  notificationNo: "",
  demoGiven: "",
  reason: "",
};

const VisitingForm = () => {
  const navigate = useNavigate();
  const { standards } = useStandards();
  const { errors, clearError, showErrors } = useFormErrors();

  const [formData, setFormData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  const selectedStd = standards.find((s) => s.name === formData.standard);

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
      const response = await api.post("/counsellor/visiting", formData);
      notify.success(response.data.message || "Visit saved successfully!");
      navigate("/dashboard/visitingtable");
    } catch (error) {
      notify.error(error.response?.data?.message || "Error submitting form.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-white">
      <div className="container w-full">
        <div className="w-full bg-white">
          <div className="bg-primary text-white text-center py-4">
            <h2 className="text-2xl font-bold">Student Visiting Form</h2>
          </div>

          <form onSubmit={handleSubmit} noValidate className="p-2 sm:p-4 lg:p-6 space-y-4 sm:space-y-6 w-full">
            <VisitingFields
              formData={formData}
              onChange={handleChange}
              standards={standards}
              selectedStd={selectedStd}
              branchOptions={selectedStd?.branches || []}
              errors={errors}
            />

            <div className="grid place-items-center w-full">
              <button
                type="submit"
                className="w-full py-3 bg-primary disabled:opacity-50 grid place-items-center text-white rounded hover:bg-opacity-90 transition text-sm sm:text-base"
                disabled={loading}
              >
                {loading ? (
                  <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                ) : (
                  "Submit"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VisitingForm;
