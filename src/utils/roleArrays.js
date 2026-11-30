// CENTRAL ROLE REGISTRY (frontend mirror of Backend/utils/roleArrays.js)
// Single source of truth for role strings + access combos used in routing/UI.

// --- the role strings ---
export const admin = "admin";
export const subAdmin = "sub-admin";
export const counsellor = "counsellor";
export const teacher = "teacher";
export const logistics = "logistics";
export const followUp = "followUp";
export const student = "student";
export const ca = "ca";
export const clerk = "clerk";

// --- groups ---
export const allRoles = [admin, subAdmin, counsellor, teacher, logistics, followUp, student, ca, clerk];
export const staffRoles = [admin, subAdmin, counsellor, teacher, logistics, followUp, ca];

export const adminRole = [admin];
export const subAdminRole = [subAdmin];
export const counsellorRole = [counsellor];
export const teacherRole = [teacher];
export const logisticsRole = [logistics];
export const followUpRole = [followUp];
export const studentRole = [student];
export const caRole = [ca];

export const counsellorLikeRoles = [counsellor, subAdmin];

// Follow-up system (log entries against students or visitings)
export const followupAccess = [admin, subAdmin, counsellor, followUp];

// Roles with a Home page (after login CA still lands on GST Students)
export const homeAccess = allRoles;

// --- access combos ---
export const adminControlsAccess = [admin];
export const regFormAccess = [counsellor, subAdmin, admin];
export const registrationTableAccess = [counsellor, subAdmin, admin, followUp];
export const filteredRegisterAccess = [admin, subAdmin];
export const studentStatisticsAccess = [admin, subAdmin, counsellor];
export const paymentWriteAccess = [counsellor, subAdmin];
export const paymentTableAccess = [admin, subAdmin, counsellor];
export const paymentExportAccess = [admin, subAdmin, counsellor];
export const studentByCounsellorAccess = [admin, subAdmin, counsellor];
export const visitingFormAccess = [counsellor, subAdmin];
export const visitingTableAccess = [counsellor, subAdmin, admin, followUp];
export const visitingEditAccess = [counsellor, subAdmin, admin, followUp];
export const visitingExportAccess = [admin, subAdmin, counsellor, followUp];
export const visitingFollowUpAccess = [admin, followUp];
export const studentReadAccess = [admin, subAdmin, counsellor];
// Full student edit is admin-only; owners use the limited updateStudentByOwner flow
export const studentUpdateAccess = [admin];
export const studentDeleteAccess = [admin];
export const collectionAccess = [admin, subAdmin, counsellor];
export const collectionManageAccess = [admin];
export const collectionSettleAccess = [admin, subAdmin, counsellor];
// Book packages & challans (same as the backend)
export const challanViewAccess = [admin, subAdmin, counsellor, logistics];
export const challanCreateAccess = [admin, logistics, subAdmin];
export const packageStickerAccess = [admin, logistics];
export const packageStockAccess = [admin, logistics, subAdmin, counsellor];
export const reportAccess = [admin, subAdmin, counsellor];
export const marksAccess = [admin, teacher];
export const questionBankManageAccess = [admin, teacher];
export const questionBankAccess = [admin, teacher, student];
export const quizManageAccess = [admin];
export const quizReadAccess = [admin, subAdmin, counsellor, student];
export const quizReadAccess1 = [admin, subAdmin, counsellor];
export const quizDashboardAccess = [student, admin, subAdmin, counsellor, followUp];
export const quizAnalyticsAccess = [admin, subAdmin, counsellor];
export const studentPdfAccess = [admin, subAdmin, counsellor, ca];
export const bulkPdfAccess = [admin];
export const caAccess = [ca];
// Video module: video users, topics, videos and uploads
export const videoManageAccess = [admin, clerk];
export const userListAccess = [admin, subAdmin, logistics, followUp];
export const userManageAccess = [admin];
// User menu: admin manages everyone, sub-admin views own team (read-only)
export const userMenuAccess = [admin, subAdmin];
export const examCenterReadAccess = [admin, subAdmin, counsellor, followUp];
export const examCenterManageAccess = [admin];
