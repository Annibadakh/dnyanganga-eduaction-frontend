import { useState, useEffect, useRef } from "react";
import api from "../../Api";
import { useAuth } from "../../Context/AuthContext";
import { FileUploadHook } from "../FileUpload/FileUploadHook";
import FileUpload from "../FileUpload/FileUpload";
import { fileUrl } from "../../utils/fileUrl";
import PackageScanField from "../Packages/PackageScanField";
import notify from "../../utils/notify";
import useFormErrors, { FieldError } from "../Generic/useFormErrors";
import { digitsOnly, mobileDigits, todayISO } from "../../utils/validators";
import { validateStudentInfo } from "./registrationValidation";
import { LABEL_CLS, RequiredMark, Select } from "../Generic/FormControls";
import CustomSelect from "../Generic/CustomSelect";

// Exam year options: the saved (or converted) year, 2 years before and 2 after (same limit on the server)
const EXAM_YEAR_RANGE = 2;

const StudentEditPage = ({ studentId: propStudentId, onClose }) => {
  const { user } = useAuth();
  const { errors, setErrors, clearError, inputCls, errAttr, showErrors } = useFormErrors();

  // Student data states
  const [studentData, setStudentData] = useState(null);
  const [searchLoader, setSearchLoader] = useState(false);
  const [searchError, setSearchError] = useState("");

  // File upload hook for photo editing
  const studentPhoto = FileUploadHook();

  // Form states
  const [submitLoader, setSubmitLoader] = useState(false);
  // Book package: needed when this edit (standard conversion) clears the fees
  const [packageCode, setPackageCode] = useState("");
  const [packageRequired, setPackageRequired] = useState(false);
  const [examCentres, setExamCentres] = useState([]);
  const [standards, setStandards] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  // Year in the middle of the exam year options; picking another option doesn't move it
  const [examYearBase, setExamYearBase] = useState(null);

  // Searchable exam centre dropdown states
  const [examCentreSearch, setExamCentreSearch] = useState("");
  const [showExamCentreDropdown, setShowExamCentreDropdown] = useState(false);
  const examCentreDropdownRef = useRef(null);

  const [formData, setFormData] = useState({
    studentName: "",
    gender: "",
    dob: "",
    motherName: "",
    address: "",
    pincode: "",
    email: "",
    studentNo: "",
    parentsNo: "",
    appNo: "",
    notificationNo: "",
    standard: "",
    previousYear: "",
    schoolCollege: "",
    preYearPercent: "",
    branch: "",
    examCentre: "",
    examYear: "",
    counsellorId: "",
    studentPhoto: "",

    // NEW
    paymentStandard: "",
    totalAmount: 0,
    amountPaid: 0,
    amountRemaining: 0,
  });

  // Search for student when component loads
  useEffect(() => {
    if (propStudentId) {
      handleStudentSearch();
    }
  }, [propStudentId]);

  // Search for student
  const handleStudentSearch = async () => {
    if (!propStudentId) return;

    setSearchLoader(true);
    setSearchError("");

    try {
      const response = await api.get(`/counsellor/student/${propStudentId}`);

      if (response.status === 200) {
        const student = response.data.student;
        setStudentData(student);
        setExamYearBase(Number(student.examYear) || null);

        // console.log("Fetched student data:", student);

        // Safely set form data with fallback values
        setFormData({
          studentName: student.studentName || "",
          gender: student.gender || "",
          dob: new Date(student.dob).toISOString().split("T")[0] || "",
          motherName: student.motherName || "",
          address: student.address || "",
          pincode: student.pincode || "",
          email: student.email || "",
          studentNo: student.studentNo || "",
          parentsNo: student.parentsNo || "",
          appNo: student.appNo || "",
          notificationNo: student.notificationNo || "",
          standard: student.standard || "",
          previousYear: student.previousYear || "",
          schoolCollege: student.schoolCollege || "",
          preYearPercent: student.preYearPercent ?? "",
          branch: student.branch || "",
          examCentre: student.examCentre || "", // This will be the centerId
          examYear: student.examYear || "",
          counsellorId: student.createdBy || "",
          studentPhoto: student.studentPhoto || "",
          paymentStandard: student.standard || "",
          totalAmount: student.totalAmount || 0,
          amountPaid: student.amountPaid || 0,
          amountRemaining: student.amountRemaining || 0,
        });

        // Find and set exam centre name for search field
        if (student.examCentre && examCentres.length > 0) {
          const selectedCentre = examCentres.find(
            (centre) => centre.centerId === student.examCentre,
          );
          if (selectedCentre) {
            setExamCentreSearch(selectedCentre.centerName);
          }
        }

        setSearchError("");
      }
    } catch (error) {
      console.error("Error in handleStudentSearch:", error);
      if (error.response?.status === 404) {
        setSearchError("Student not found with this ID");
      } else {
        setSearchError("Error fetching student data. Please try again.");
      }
      setStudentData(null);
    } finally {
      setSearchLoader(false);
    }
  };

  // Filter function for searchable exam centre dropdown
  const filteredExamCentres = examCentres.filter((centre) =>
    centre.centerName.toLowerCase().includes(examCentreSearch.toLowerCase()),
  );

  // Click outside handler for exam centre dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        examCentreDropdownRef.current &&
        !examCentreDropdownRef.current.contains(event.target)
      ) {
        setShowExamCentreDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Handle exam centre selection
  const handleExamCentreSelect = (centre) => {
    clearError("examCentre");
    setFormData((prevData) => ({
      ...prevData,
      examCentre: centre.centerId, // Store only centerId
    }));
    setExamCentreSearch(centre.centerName);
    setShowExamCentreDropdown(false);
  };

  // Clear exam centre filter
  const clearExamCentreFilter = () => {
    setFormData((prevData) => ({
      ...prevData,
      examCentre: "",
    }));
    setExamCentreSearch("");
  };

  // Fetch exam centres
  useEffect(() => {
    api
      .get("/admin/getExamCenters")
      .then((response) => {
        setExamCentres(response.data.data);
      })
      .catch((error) => {
        console.error("Error fetching exam centers", error);
      });
  }, []);

  // Fetch counsellors and sub-admins (for the Counsellor field)
  useEffect(() => {
    api
      .get("/admin/getUser")
      .then((response) => setCounsellors(response.data.data || []))
      .catch((error) => console.error("Error fetching counsellors", error));
  }, []);

  // Fetch active standards (name, fees, previous year, branches)
  useEffect(() => {
    api
      .get("/simple/standards")
      .then((response) => {
        const rawStandards = response.data.data || [];

        const parsedStandards = rawStandards.map((std) => {
          let branches = [];
          if (Array.isArray(std.branches)) {
            branches = std.branches;
          } else if (typeof std.branches === "string" && std.branches.trim()) {
            try {
              const parsed = JSON.parse(std.branches);
              branches = Array.isArray(parsed) ? parsed : [];
            } catch (err) {
              console.error(
                `Error parsing branches for standard "${std.name}"`,
                err,
              );
              branches = [];
            }
          }
          return { ...std, branches };
        });

        setStandards(parsedStandards);
      })
      .catch((error) => {
        console.error("Error fetching standards", error);
      });
  }, []);

  // Update exam centre search when exam centres are loaded and student data exists
  useEffect(() => {
    if (studentData && examCentres.length > 0 && formData.examCentre) {
      const selectedCentre = examCentres.find(
        (centre) => centre.centerId === formData.examCentre,
      );
      if (selectedCentre) {
        setExamCentreSearch(selectedCentre.centerName);
      }
    }
  }, [examCentres, studentData, formData.examCentre]);

  // When editing, the student record doesn't carry branch options.
  // Populate branchType/branches from the Standard table once loaded.
  useEffect(() => {
    if (!formData.standard || standards.length === 0) return;
    const std = standards.find((s) => s.name === formData.standard);
    if (!std) return;
    const options = std.branches && Array.isArray(std.branches) ? std.branches : [];
    setFormData((prev) => ({
      ...prev,
      // An old Med/Grp that isn't one of the standard's options (e.g. "SEMI ENGLISH")
      // is cleared so the user has to pick a valid one before saving
      branch: options.length && prev.branch && !options.includes(prev.branch) ? "" : prev.branch,
      branchType: prev.branchType || std.branchType || "",
      branches:
        prev.branches && prev.branches.length > 0
          ? prev.branches
          : std.branches && Array.isArray(std.branches)
            ? std.branches
            : [],
    }));
  }, [formData.standard, standards]);

  const applyStandardLogic = (standard) => {
    const currDate = new Date();
    const currentYear = currDate.getFullYear();
    const currMonth = currDate.getMonth();
    const nextYear = currMonth < 4 ? currentYear : currentYear + 1;

    const std = standards.find((s) => s.name === standard) || null;
    const isCombined = typeof standard === "string" && standard.includes("+");

    return {
      previousYear: std?.previousYear || "",
      examYear: (isCombined ? nextYear : currentYear).toString(),
      paymentStandard: standard || "",
      totalAmount: std?.totalFees ?? 0,
      branchType: std?.branchType || "",
      branches:
        std?.branches && Array.isArray(std.branches) ? std.branches : [],
    };
  };

  // A combined package ("11th+12th" / "9th+10th") converts to its base standard
  // via baseStandardId. Only standards with baseStandardId can convert.
  const getConversionTarget = () => {
    const std = standards.find((s) => s.name === formData.standard);
    if (!std || !std.baseStandardId) return null; // Only standards with baseStandardId can convert
    return standards.find((s) => s.id === std.baseStandardId) || null;
  };

  // Standard change (dropdown or the Convert button); nothing is saved until the form is submitted
  const changeStandard = (name) => {
    if (!name || name === formData.standard) return;
    clearError("branch");

    const standardFields = applyStandardLogic(name);

    // Back to the saved standard: bring back everything that came with it
    if (name === studentData.standard) {
      setFormData((prev) => ({
        ...prev,
        ...standardFields,
        standard: name,
        branch: studentData.branch || "",
        previousYear: studentData.previousYear || "",
        examYear: studentData.examYear || "",
        totalAmount: studentData.totalAmount || 0,
        amountRemaining: studentData.amountRemaining || 0,
      }));
      setExamYearBase(Number(studentData.examYear) || null);
      return;
    }

    const newTotalAmount = Number(standardFields.totalAmount || 0);
    const amountPaid = Number(formData.amountPaid || 0);

    // Already paid more than the new standard's fees (the server checks it too)
    if (amountPaid > newTotalAmount) {
      notify.warn(
        `Standard cannot be changed: the amount already paid (₹${amountPaid}) is more than the fees of ${name} (₹${newTotalAmount}).`,
      );
      return;
    }

    setFormData((prev) => ({
      ...prev,
      standard: name,
      branch: "", // Reset branch - user must re-select for new standard
      ...standardFields,
      amountRemaining: newTotalAmount - amountPaid,
    }));
    setExamYearBase(Number(standardFields.examYear));
  };

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "studentNo" || name === "parentsNo") value = mobileDigits(value);
    if (name === "pincode") value = digitsOnly(value, 6);
    clearError(name);
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      // App / notification numbers must stay one of the two numbers
      if (name === "studentNo" || name === "parentsNo") {
        for (const k of ["appNo", "notificationNo"]) {
          if (next[k] && next[k] !== next.studentNo && next[k] !== next.parentsNo) next[k] = "";
        }
      }
      return next;
    });
  };

  const resetForm = () => {
    setErrors({});
    setStudentData(null);
    setSearchError("");
    setFormData({
      studentName: "",
      gender: "",
      dob: "",
      motherName: "",
      address: "",
      pincode: "",
      email: "",
      studentNo: "",
      parentsNo: "",
      appNo: "",
      notificationNo: "",
      standard: "",
      previousYear: "",
      schoolCollege: "",
      preYearPercent: "",
      branch: "",
      examCentre: "",
      examYear: "",
      studentPhoto: "",
    });
    studentPhoto.resetUpload();
    setExamCentreSearch("");
    setExamYearBase(null);
  };

  // Standard options: active ones, plus the student's own even if it is inactive
  const standardOptions = standards.map((s) => ({ value: s.name, label: s.name }));
  if (studentData?.standard && !standards.some((s) => s.name === studentData.standard)) {
    standardOptions.unshift({ value: studentData.standard, label: studentData.standard });
  }

  // Fees get cleared by this edit (standard changed to one whose fee equals the amount paid)
  const newStandardRow = standards.find((s) => s.name === formData.standard);
  const becomesFullyPaid =
    !!studentData &&
    Number(studentData.amountRemaining) > 0 &&
    Number(formData.amountRemaining) === 0 &&
    formData.standard !== studentData.standard;

  const examYearOptions = examYearBase
    ? Array.from({ length: EXAM_YEAR_RANGE * 2 + 1 }, (_, i) => String(examYearBase - EXAM_YEAR_RANGE + i))
    : [];

  // Counsellor: active users, plus the student's current one even if inactive
  const counsellorOptions = counsellors
    .filter((c) => c.isActive || c.uuid === studentData?.createdBy)
    .map((c) => ({
      value: c.uuid,
      label: `${c.name}${c.role === "sub-admin" ? " (Sub-admin)" : ""}${c.isActive ? "" : " (Inactive)"}`,
    }));
  const isFullyPaid = !!studentData && Number(studentData.amountRemaining) === 0;
  const counsellorChanged = !!studentData && formData.counsellorId !== studentData.createdBy;

  const standardChanged = !!studentData && formData.standard !== studentData.standard;

  // A seat number belongs to one centre + exam year + exam; the server clears it when any of them changes
  const examIdOf = (name) => {
    const s = standards.find((row) => row.name === name);
    return s ? s.baseStandardId || s.id : null;
  };
  const seatWillReset =
    studentData?.SeatNum != null &&
    ((standardChanged && examIdOf(formData.standard) !== examIdOf(studentData.standard)) ||
      (formData.examCentre !== "" && Number(formData.examCentre) !== Number(studentData.examCentre)) ||
      Number(formData.examYear) !== Number(studentData.examYear));

  // Handle photo upload
  const handleStudentPhotoUpload = async (type = "students") => {
    const imageUrl = await studentPhoto.uploadImage(type);

    if (imageUrl && imageUrl.trim() !== "") {
      setFormData((prevData) => ({
        ...prevData,
        studentPhoto: imageUrl,
      }));
    } else {
      console.error("Student photo upload failed - no valid URL returned");
    }
  };

  // Handle combined update submission
  const handleCombinedUpdate = async (e) => {
    e.preventDefault();
    const found = await validateStudentInfo(formData);
    if (Object.keys(found).length) return showErrors(found);
    if (becomesFullyPaid && counsellorChanged) {
      notify.warn("This standard change clears the fees. Change and save the counsellor first, then the standard.");
      return;
    }
    if (becomesFullyPaid && packageRequired && !packageCode) {
      notify.warn("Scan the student's book package (the fees get cleared with this change).");
      return;
    }
    setSubmitLoader(true);

    try {
      // Prepare update data
      const updateData = { ...formData };
      updateData.studentId = studentData.studentId;
      updateData.packageCode = becomesFullyPaid && packageRequired ? packageCode : "";

      // If there's a new photo uploaded, include it in the update
      if (studentPhoto.isSaved && studentPhoto.imageUrl) {
        updateData.studentPhoto = formData.studentPhoto;
        updateData.prevPhotoUrl = studentData.studentPhoto || "";
      } else {
        // Keep the existing photo
        updateData.studentPhoto = studentData.studentPhoto;
      }

      const response = await api.put(
        `/counsellor/updateStudentCombined/${studentData.studentId}`,
        updateData,
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      if (response.status === 200) {
        notify.success("Student details updated successfully!");
        handleCloseModal();
      }
    } catch (error) {
      if (error.response?.status === 400) {
        notify.error(error.response.data.message);
      } else {
        console.error("Error updating student:", error);
        notify.error("Error updating student details. Please try again.");
      }
    } finally {
      setSubmitLoader(false);
    }
  };

  const handleCloseModal = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="w-full bg-white">
      <div className="container w-full">
        <div className="w-full bg-white">
          <div className="bg-primary text-white text-center py-4">
            <h2 className="text-2xl font-bold">Edit Student Registration</h2>
          </div>

          {/* Loading State */}
          {searchLoader && (
            <div className="p-8 text-center">
              <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p>Loading student data...</p>
            </div>
          )}

          {/* Error State */}
          {searchError && (
            <div className="p-4 bg-red-50 border border-red-200">
              <p className="text-red-600 text-center">{searchError}</p>
            </div>
          )}

          {/* Student Edit Form */}
          {!searchLoader && !searchError && studentData && (
            <div className="p-2 sm:p-4">
              <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">
                    Edit Student Details & Photo
                  </h3>
                  <button
                    onClick={handleCloseModal}
                    className="text-gray-500 hover:text-gray-700 text-xl font-bold"
                  >
                    ×
                  </button>
                </div>

                <form
                  onSubmit={handleCombinedUpdate}
                  noValidate
                  className="space-y-4 sm:space-y-6 w-full"
                >
                  {/* Photo Upload Section */}
                  <div className="mb-4 sm:mb-6 w-full border rounded-lg shadow-sm p-2 sm:p-4 lg:p-6 bg-blue-50">
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-blue-800">
                      Student Photo
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      {/* Current Photo Preview */}
                      <div className="border rounded-lg shadow-sm p-2 sm:p-4 bg-white">
                        <h4 className="text-base font-semibold mb-3 text-gray-700">
                          Current Photo
                        </h4>
                        <div className="flex justify-center">
                          {studentData.studentPhoto ? (
                            <div className="relative">
                              <img
                                src={fileUrl(studentData.studentPhoto)}
                                alt="Current student photo"
                                className="w-32 sm:w-40 h-40 sm:h-48 object-cover border-2 border-gray-300 rounded-lg shadow-md"
                                onError={(e) => {
                                  e.target.style.display = "none";
                                  e.target.nextSibling.style.display = "flex";
                                }}
                              />
                              <div className="hidden w-32 sm:w-40 h-40 sm:h-48 bg-gray-200 border-2 border-gray-300 rounded-lg items-center justify-center text-gray-500">
                                <div className="text-center px-2">
                                  <svg
                                    className="w-6 sm:w-8 h-6 sm:h-8 mx-auto mb-2 text-gray-400"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth="2"
                                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 002 2v12a2 2 0 002 2z"
                                    ></path>
                                  </svg>
                                  <p className="text-xs">Image not available</p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="w-32 sm:w-40 h-40 sm:h-48 bg-gray-200 border-2 border-gray-300 rounded-lg flex items-center justify-center text-gray-500">
                              <div className="text-center px-2">
                                <svg
                                  className="w-6 sm:w-8 h-6 sm:h-8 mx-auto mb-2 text-gray-400"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 002 2v12a2 2 0 002 2z"
                                  ></path>
                                </svg>
                                <p className="text-xs font-medium">
                                  No Photo Available
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* New Photo Upload */}
                      <div className="border rounded-lg shadow-sm p-2 sm:p-4 bg-white">
                        <h4 className="text-base font-semibold mb-3 text-gray-700">
                          Upload New Photo (Optional)
                        </h4>
                        <FileUpload
                          title="Select New Student Photo"
                          imageUrl={studentPhoto.imageUrl}
                          error={studentPhoto.error}
                          loader={studentPhoto.loader}
                          isSaved={studentPhoto.isSaved}
                          imageType="students"
                          onFileUpload={studentPhoto.handleFileUpload}
                          onUploadImage={handleStudentPhotoUpload}
                          onRemovePhoto={studentPhoto.removePhoto}
                        />
                        {studentPhoto.imageUrl && (
                          <div className="mt-3 text-center">
                            <p className="text-sm text-green-600 font-medium">
                              {studentPhoto.isSaved
                                ? "✓ Photo ready for update"
                                : "Please save the photo first"}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Personal Details Section */}
                  <div className="mb-4 sm:mb-6 w-full border rounded-lg shadow-sm p-2 sm:p-4 lg:p-6">
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-tertiary">
                      Student Personal Details
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 w-full">
                      <div>
                        <label className={LABEL_CLS}>Student Name<RequiredMark /></label>
                        <input
                          type="text"
                          name="studentName"
                          value={formData.studentName}
                          onChange={handleChange}
                          placeholder="Enter Student Name"
                          className={inputCls("studentName")}
                          {...errAttr("studentName")}
                        />
                        <FieldError msg={errors.studentName} />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Gender<RequiredMark /></label>
                        <select
                          name="gender"
                          value={formData.gender}
                          onChange={handleChange}
                          className={inputCls("gender")}
                          {...errAttr("gender")}
                        >
                          <option value="">Select Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                        <FieldError msg={errors.gender} />
                      </div>
                      <div>
                        <div className="w-full">
                          <label className={LABEL_CLS}>Date of Birth<RequiredMark /></label>
                          <input
                            type="date"
                            name="dob"
                            value={formData.dob}
                            onChange={handleChange}
                            max={todayISO()}
                            className={inputCls("dob")}
                            {...errAttr("dob")}
                          />
                        </div>
                        <FieldError msg={errors.dob} />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Mother's Name<RequiredMark /></label>
                        <input
                          type="text"
                          name="motherName"
                          value={formData.motherName}
                          onChange={handleChange}
                          placeholder="Enter Mother's Name"
                          className={inputCls("motherName")}
                          {...errAttr("motherName")}
                        />
                        <FieldError msg={errors.motherName} />
                      </div>
                      <div className="lg:col-span-2">
                        <label className={LABEL_CLS}>Address<RequiredMark /></label>
                        <textarea
                          name="address"
                          value={formData.address}
                          onChange={handleChange}
                          placeholder="Enter Address"
                          rows="3"
                          className={inputCls("address", "resize-vertical")}
                          {...errAttr("address")}
                        />
                        <FieldError msg={errors.address} />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Pincode<RequiredMark /></label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          name="pincode"
                          value={formData.pincode}
                          onChange={handleChange}
                          placeholder="Enter Pincode"
                          className={inputCls("pincode")}
                          {...errAttr("pincode")}
                        />
                        <FieldError msg={errors.pincode} />
                      </div>
                    </div>
                  </div>

                  {/* Educational Details Section */}
                  <div className="mb-4 sm:mb-6 w-full border rounded-lg shadow-sm p-2 sm:p-4 lg:p-6">
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-tertiary">
                      Student Educational Details
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 w-full">
                      {/* Standard Field */}
                      <div className="w-full flex flex-col gap-3 order-1">
                        <div>
                          <Select
                            label="Standard"
                            required
                            name="standard"
                            value={formData.standard}
                            onChange={(e) => changeStandard(e.target.value)}
                            options={standardOptions}
                            disabled={isFullyPaid}
                            className={isFullyPaid ? "bg-gray-100 cursor-not-allowed" : ""}
                          />
                          {isFullyPaid ? (
                            <p className="text-gray-500 text-xs mt-1">
                              Standard cannot be changed for a fully paid student.
                            </p>
                          ) : (
                            standardChanged && (
                              <p className="text-amber-600 text-xs mt-1">
                                {becomesFullyPaid
                                  ? "The fees will be fully paid after this change."
                                  : `Fees ₹${formData.totalAmount}, paid ₹${formData.amountPaid}, remaining ₹${formData.amountRemaining}.`}{" "}
                                Not saved until you update.
                              </p>
                            )
                          )}
                        </div>

                        {!isFullyPaid && getConversionTarget() && (
                          <button
                            type="button"
                            onClick={() => changeStandard(getConversionTarget().name)}
                            className="bg-primary hover:bg-blue-700 text-white px-4 py-2 rounded transition"
                          >
                            Convert to {getConversionTarget().name}
                          </button>
                        )}
                      </div>
                      <div className="w-full order-1">
                        <label className={LABEL_CLS}>Previous Year</label>
                        <input
                          type="text"
                          name="previousYear"
                          disabled
                          value={formData.previousYear}
                          onChange={handleChange}
                          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-300 text-sm sm:text-base"
                          required
                        />
                      </div>

                      {/* Previous Year Percentage */}
                      <div className="order-2">
                        <label className={LABEL_CLS}>Previous Year Percentage<RequiredMark /></label>
                        <input
                          type="number"
                          name="preYearPercent"
                          placeholder="Enter Previous Year Percentage"
                          value={formData.preYearPercent}
                          onWheel={(e) => e.target.blur()}
                          onChange={handleChange}
                          className={inputCls("preYearPercent")}
                          {...errAttr("preYearPercent")}
                          min="0"
                          max="100"
                          step="0.01"
                        />
                        <FieldError msg={errors.preYearPercent} />
                      </div>

                      {/* Branch/Medium select — always visible, disabled until a standard is chosen */}
                      <div className="order-3">
                      <label className={LABEL_CLS}>{formData.branchType === "GROUP" ? "Group" : "Medium"}<RequiredMark /></label>
                      <select
                        name="branch"
                        value={formData.branch}
                        onChange={handleChange}
                        disabled={
                          !formData.standard || formData.branches?.length === 0
                        }
                        className={inputCls(
                          "branch",
                          !formData.standard || formData.branches?.length === 0
                            ? "bg-gray-100 cursor-not-allowed"
                            : "",
                        )}
                        {...errAttr("branch")}
                      >
                        <option value="">
                          {!formData.standard
                            ? "Select Standard First"
                            : formData.branchType === "GROUP"
                              ? "Select Group"
                              : "Select Medium"}
                        </option>
                        {formData.branches?.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                      <FieldError msg={errors.branch} />
                      </div>

                      {/* School/College Name */}
                      <div className="order-4">
                        <label className={LABEL_CLS}>School / College Name<RequiredMark /></label>
                        <input
                          type="text"
                          name="schoolCollege"
                          value={formData.schoolCollege}
                          onChange={handleChange}
                          placeholder="Enter School/College Name"
                          className={inputCls("schoolCollege")}
                          {...errAttr("schoolCollege")}
                        />
                        <FieldError msg={errors.schoolCollege} />
                      </div>
                    </div>
                  </div>

                  {/* Contact Details Section */}
                  <div className="mb-4 sm:mb-6 w-full border rounded-lg shadow-sm p-2 sm:p-4 lg:p-6">
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-tertiary">
                      Student Contact Details
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 w-full">
                      <div>
                        <label className={LABEL_CLS}>Student Email<RequiredMark /></label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="Enter Student Email"
                          className={inputCls("email")}
                          {...errAttr("email")}
                        />
                        <FieldError msg={errors.email} />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Student Mobile No<RequiredMark /></label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          name="studentNo"
                          value={formData.studentNo}
                          onChange={handleChange}
                          placeholder="Enter Student Mobile No."
                          className={inputCls("studentNo")}
                          {...errAttr("studentNo")}
                        />
                        <FieldError msg={errors.studentNo} />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Parents Mobile No<RequiredMark /></label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          name="parentsNo"
                          value={formData.parentsNo}
                          onChange={handleChange}
                          placeholder="Enter Parents Mobile No."
                          className={inputCls("parentsNo")}
                          {...errAttr("parentsNo")}
                        />
                        <FieldError msg={errors.parentsNo} />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>App. No<RequiredMark /></label>
                        <select
                          name="appNo"
                          value={formData.appNo}
                          onChange={handleChange}
                          className={inputCls("appNo")}
                          {...errAttr("appNo")}
                        >
                          <option value="">Select App. No.</option>
                          {formData.studentNo && (
                            <option value={formData.studentNo}>
                              Student No. ({formData.studentNo})
                            </option>
                          )}
                          {formData.parentsNo && (
                            <option value={formData.parentsNo}>
                              Parent No. ({formData.parentsNo})
                            </option>
                          )}
                        </select>
                        <FieldError msg={errors.appNo} />
                      </div>

                      <div className="lg:col-span-2">
                        <label className={LABEL_CLS}>Notification No<RequiredMark /></label>
                        <select
                          name="notificationNo"
                          value={formData.notificationNo}
                          onChange={handleChange}
                          className={inputCls("notificationNo")}
                          {...errAttr("notificationNo")}
                        >
                          <option value="">Select Notification No.</option>
                          {formData.studentNo && (
                            <option value={formData.studentNo}>
                              Student Mobile No. ({formData.studentNo})
                            </option>
                          )}
                          {formData.parentsNo && (
                            <option value={formData.parentsNo}>
                              Parent Mobile No. ({formData.parentsNo})
                            </option>
                          )}
                        </select>
                        <FieldError msg={errors.notificationNo} />
                      </div>
                    </div>
                  </div>

                  {/* Exam Centre and Form Details Section */}
                  <div className="mb-4 sm:mb-6 w-full border rounded-lg shadow-sm p-2 sm:p-4 lg:p-6">
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-tertiary">
                      Student Exam Centre and Form Details
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 w-full">
                      {/* Searchable Exam Centre Dropdown */}
                      <div
                        className="relative w-full"
                        ref={examCentreDropdownRef}
                      >
                        <div className="relative">
                          <label className={LABEL_CLS}>Exam Centre<RequiredMark /></label>
                          <input
                            type="text"
                            placeholder="Search exam centres..."
                            value={examCentreSearch}
                            onChange={(e) => {
                              setExamCentreSearch(e.target.value);
                              setShowExamCentreDropdown(true);
                            }}
                            onFocus={() => setShowExamCentreDropdown(true)}
                            className={inputCls("examCentre", "pr-8")}
                            {...errAttr("examCentre")}
                          />
                          {formData.examCentre && (
                            <button
                              type="button"
                              onClick={clearExamCentreFilter}
                              className="absolute right-2 top-1/2 transform text-xl font-bold -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                              ×
                            </button>
                          )}
                        </div>

                        {showExamCentreDropdown && (
                          <div className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg mt-1 max-h-60 overflow-y-auto shadow-lg">
                            <div
                              className="p-2 hover:bg-gray-100 cursor-pointer border-b"
                              onClick={() => {
                                clearExamCentreFilter();
                                setShowExamCentreDropdown(false);
                              }}
                            >
                              Select Exam Centre
                            </div>
                            {filteredExamCentres.map((centre) => (
                              <div
                                key={centre.centerId}
                                className="p-2 hover:bg-gray-100 cursor-pointer"
                                onClick={() => handleExamCentreSelect(centre)}
                              >
                                {centre.centerName}
                              </div>
                            ))}
                            {filteredExamCentres.length === 0 &&
                              examCentreSearch && (
                                <div className="p-2 text-gray-500">
                                  No exam centres found
                                </div>
                              )}
                          </div>
                        )}
                        <FieldError msg={errors.examCentre} />
                      </div>

                      {/* Exam Year Field */}
                      <Select
                        label="Exam Year"
                        required
                        name="examYear"
                        value={String(formData.examYear)}
                        onChange={handleChange}
                        options={examYearOptions}
                        wrapperClassName="w-full"
                      />

                      {/* Counsellor: can be changed only while fees are pending */}
                      <div className="w-full">
                        <CustomSelect
                          label="Counsellor"
                          options={counsellorOptions}
                          value={counsellorOptions.find((o) => o.value === formData.counsellorId) || null}
                          onChange={(option) =>
                            setFormData((prev) => ({ ...prev, counsellorId: option?.value || studentData.createdBy }))
                          }
                          placeholder="Select Counsellor"
                          isClearable={false}
                          isRequired={false}
                          isDisabled={isFullyPaid}
                        />
                        {isFullyPaid ? (
                          <p className="text-gray-500 text-xs mt-1">
                            Counsellor cannot be changed for a fully paid student.
                          </p>
                        ) : (
                          counsellorChanged && (
                            <p className="text-amber-600 text-xs mt-1">
                              This student and all their payments will move to the new counsellor in reports.
                            </p>
                          )
                        )}
                      </div>
                    </div>

                    {seatWillReset && (
                      <p className="mt-3 text-amber-600 text-sm font-medium bg-amber-50 border border-amber-200 rounded p-3">
                        This student&apos;s seat number ({studentData.SeatNum}) will be removed because the exam,
                        exam centre or exam year is changed. Use &quot;Continue&quot; on the Exam Centre page to give a new one.
                      </p>
                    )}
                  </div>

                  <div className="w-full">
                    <label className={LABEL_CLS}>Total Fees</label>

                    <input
                      type="number"
                      value={formData.totalAmount}
                      disabled
                      className="w-full px-3 py-2 border rounded bg-gray-100"
                    />
                  </div>

                  <div className="w-full">
                    <label className={LABEL_CLS}>Amount Paid</label>

                    <input
                      type="number"
                      value={formData.amountPaid}
                      disabled
                      className="w-full px-3 py-2 border rounded bg-gray-100"
                    />
                  </div>

                  <div className="w-full">
                    <label className={LABEL_CLS}>Amount Remaining</label>

                    <input
                      type="number"
                      value={formData.amountRemaining}
                      disabled
                      className="w-full px-3 py-2 border rounded bg-gray-100"
                    />
                  </div>

                  {becomesFullyPaid && (
                    <PackageScanField
                      active
                      studentId={studentData.studentId}
                      standardId={newStandardRow?.id}
                      branch={formData.branch}
                      value={packageCode}
                      onChange={setPackageCode}
                      onRequiredChange={setPackageRequired}
                    />
                  )}

                  {/* Submit Button */}
                  <div className="grid place-items-center w-full">
                    {formData.examCentre ? (
                      <button
                        type="submit"
                        disabled={submitLoader}
                        className="w-full max-w-md py-3 bg-green-600 disabled:opacity-50 grid place-items-center text-white rounded hover:bg-green-700 transition text-sm sm:text-base font-medium"
                      >
                        {submitLoader ? (
                          <span className="flex items-center justify-center">
                            <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                            Updating Details...
                          </span>
                        ) : (
                          "Update Student Details"
                        )}
                      </button>
                    ) : (
                      <div className="mb-4 max-w-md w-full">
                        <p className="text-amber-600 text-sm font-medium bg-amber-50 border border-amber-200 rounded p-3 text-center">
                          Please select an Exam Centre to update details
                        </p>
                      </div>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentEditPage;
