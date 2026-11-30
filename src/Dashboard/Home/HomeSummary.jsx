import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Clock,
  Database,
  FileText,
  Package,
  Phone,
  PhoneOff,
  PlayCircle,
  Truck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import api from "../../Api";
import { useAuth } from "../../Context/AuthContext";
import Button from "../Generic/Button";
import DataTable from "../Generic/DataTable";
import StatCard from "../Generic/StatCard";

const REGISTRATIONS_TODAY = { key: "registrationsToday", title: "Registrations Today", icon: UserPlus, color: "blue", to: "registertable" };
const VISITS_TODAY = { key: "visitsToday", title: "Visits Today", icon: ClipboardList, color: "green", to: "visitingtable" };
const NEVER_CALLED = { key: "visitsNeverCalled", title: "Visits Never Called", icon: PhoneOff, color: "red", to: "visitingtable" };
const IN_TRANSIT = { key: "challansInTransit", title: "Challans Not Yet Received", icon: Truck, color: "orange", to: "chalan" };

const COUNSELLOR_HOME = {
  cards: [
    REGISTRATIONS_TODAY,
    VISITS_TODAY,
    NEVER_CALLED,
    { key: "challansToReceive", title: "Challans To Receive", icon: Truck, color: "orange", to: "chalan" },
  ],
  shortcuts: [
    { label: "Registration Form", to: "register" },
    { label: "Visiting Form", to: "visiting" },
  ],
};

// What each role sees. `key` = number from GET /simple/home (Backend/controllers/homeController.js),
// `to` = page that opens on click.
const HOME_BY_ROLE = {
  admin: {
    cards: [
      REGISTRATIONS_TODAY,
      VISITS_TODAY,
      { key: "collectionsPending", title: "Collections To Verify", icon: Wallet, color: "yellow", to: "collection" },
      IN_TRANSIT,
    ],
  },
  "sub-admin": COUNSELLOR_HOME,
  counsellor: COUNSELLOR_HOME,
  followUp: {
    cards: [
      { key: "myFollowupsToday", title: "My Follow-ups Today", icon: Phone, color: "blue" },
      NEVER_CALLED,
      VISITS_TODAY,
      { key: "activeVisits", title: "Active Visits", icon: Users, color: "purple", to: "visitingtable" },
    ],
    shortcuts: [
      { label: "Visiting Table", to: "visitingtable" },
      { label: "Register Table", to: "registertable" },
    ],
  },
  logistics: {
    cards: [
      IN_TRANSIT,
      { key: "challansToday", title: "Challans Today", icon: FileText, color: "blue", to: "chalan" },
      { key: "deliveredToday", title: "Delivered Today", icon: CheckCircle2, color: "green", to: "chalan" },
      { key: "packagesInTransit", title: "Packages In Transit", icon: Package, color: "purple", to: "chalan" },
    ],
    shortcuts: [
      { label: "Create Challan", to: "chalan/new" },
      { label: "Challan Management", to: "chalan" },
      { label: "Package Stock", to: "package-stock" },
    ],
  },
  teacher: {
    cards: [
      {
        key: "studentsWithoutMarks",
        title: "Students Without Marks",
        subtitle: (data) => (data.examYear ? `Exam year ${data.examYear}` : ""),
        icon: Clock,
        color: "orange",
        to: "marksentry",
      },
      { key: "chapters", title: "Chapters", icon: BookOpen, color: "blue", to: "question-bank" },
      { key: "questions", title: "Questions", icon: Database, color: "purple", to: "question-bank" },
    ],
    shortcuts: [
      { label: "Marks Entry", to: "marksentry" },
      { label: "Question Bank", to: "question-bank" },
    ],
  },
  student: {
    cards: [
      { key: "quizzesLive", title: "Quizzes Live Now", icon: PlayCircle, color: "green", to: "quizzes" },
      { key: "quizzesUpcoming", title: "Upcoming Quizzes", icon: Clock, color: "blue", to: "quizzes" },
      { key: "practiceTests", title: "Practice Tests Done", icon: ClipboardList, color: "purple", to: "practice" },
    ],
  },
  ca: {
    cards: [
      { key: "invoicesToday", title: "Invoices Today", icon: FileText, color: "blue", to: "ca-students" },
      { key: "gstInvoicesMonth", title: "GST Invoices This Month", icon: FileText, color: "green", to: "ca-students" },
      { key: "nonGstInvoicesMonth", title: "Non-GST Invoices This Month", icon: FileText, color: "purple", to: "ca-students" },
    ],
    shortcuts: [{ label: "GST Students", to: "ca-students" }],
  },
  clerk: {
    cards: [
      { key: "activeVideoUsers", title: "Active Video Users", icon: Users, color: "blue", to: "video-users" },
      { key: "videosReady", title: "Videos Ready", icon: CheckCircle2, color: "green", to: "videos" },
      { key: "videosInProgress", title: "Uploading / Converting", icon: Clock, color: "orange", to: "videos" },
      { key: "videosFailed", title: "Failed Videos", icon: CircleAlert, color: "red", to: "videos" },
    ],
    shortcuts: [
      { label: "Video Users", to: "video-users" },
      { label: "Videos", to: "videos" },
    ],
  },
};

const MARKS_COLUMNS = [
  { header: "Exam Centre", accessor: "centre" },
  { header: "Standard", accessor: "standard" },
  { header: "Students Without Marks", accessor: "pending" },
];

// Top of the home page for every role: number cards + shortcuts. One API call.
const HomeSummary = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api
      .get("/simple/home")
      .then((res) => setData(res.data.data || {}))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const home = HOME_BY_ROLE[user?.role];
  if (!home) return null;

  const base = user.role === "student" ? "/student" : "/dashboard";
  const { cards, shortcuts = [] } = home;

  return (
    <section aria-label="Summary" className="space-y-4">
      {failed && (
        <p role="alert" className="text-sm text-red-600">
          Couldn&apos;t load the latest numbers. Please refresh the page.
        </p>
      )}

      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${cards.length === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
        {cards.map(({ key, title, subtitle, icon, color, to }) => {
          const card = (
            <StatCard
              title={title}
              value={loading ? "..." : (data[key] ?? "-")}
              subtitle={subtitle?.(data)}
              icon={icon}
              color={color}
            />
          );
          return to ? (
            <Link key={key} to={`${base}/${to}`} className="block h-full rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300">
              {card}
            </Link>
          ) : (
            <div key={key}>{card}</div>
          );
        })}
      </div>

      {shortcuts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {shortcuts.map(({ label, to }, i) => (
            <Button key={to} variant={i === 0 ? "primary" : "outline"} onClick={() => navigate(`${base}/${to}`)}>
              {label}
            </Button>
          ))}
        </div>
      )}

      {data.marksPending?.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-4 md:p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Marks Still To Be Entered</h2>
          <DataTable columns={MARKS_COLUMNS} data={data.marksPending} rowKey="key" wrapperClassName="" />
        </div>
      )}
    </section>
  );
};

export default HomeSummary;
