import * as yup from "yup";
import { LOCAL_NAME_REGEX, LOCAL_NAME_MSG, MOBILE_REGEX, MOBILE_MSG, validateWith } from "../../utils/validators";

// Visiting form rules. Lighter than registration on purpose:
// a village name is a valid address, and student / parent may share one number.
const visitingSchema = yup.object({
  studentName: yup.string().trim().required("Student name is required").matches(LOCAL_NAME_REGEX, LOCAL_NAME_MSG),
  gender: yup.string().required("Please select gender").oneOf(["Male", "Female"], "Please select gender"),
  address: yup
    .string()
    .trim()
    .required("Address is required")
    .min(3, "Enter the village / area name")
    .max(250, "Address must be at most 250 characters"),
  standard: yup.string().required("Please select standard"),
  branch: yup.string().trim().required("Please select medium / group"),
  previousYearPercent: yup
    .number()
    .transform((v, orig) => (orig === "" || orig === null ? undefined : v))
    .typeError("Enter a valid percentage")
    .required("Previous year percentage is required")
    .min(0, "Percentage cannot be below 0")
    .max(100, "Percentage cannot be above 100")
    .test("decimals", "Use at most 2 decimal places", (v) => v === undefined || /^\d+(\.\d{1,2})?$/.test(String(v))),
  schoolCollege: yup
    .string()
    .trim()
    .required("School / college name is required")
    .min(2, "Enter the school / college name")
    .max(200, "At most 200 characters"),
  studentNo: yup.string().required("Student mobile number is required").matches(MOBILE_REGEX, MOBILE_MSG),
  parentsNo: yup.string().required("Parent mobile number is required").matches(MOBILE_REGEX, MOBILE_MSG),
  notificationNo: yup
    .string()
    .required("Please select notification number")
    .test("one-of-numbers", "Select the student or parent number", function (v) {
      const { studentNo, parentsNo } = this.parent;
      return !v || v === studentNo || v === parentsNo;
    }),
  demoGiven: yup.string().required("Please select if demo was given").oneOf(["YES", "NO"], "Please select if demo was given"),
  reason: yup
    .string()
    .trim()
    .required("Reason is required")
    .min(2, "Enter the reason")
    .max(500, "At most 500 characters"),
});

export const validateVisiting = (formData) => validateWith(visitingSchema, formData);
