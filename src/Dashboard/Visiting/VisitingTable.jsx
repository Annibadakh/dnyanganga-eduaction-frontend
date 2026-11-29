import React, { useState, useEffect, useRef, useContext } from "react";
import api from "../../Api";
import { useAuth } from "../../Context/AuthContext";
import VisitingFormView from "./VisitingFormView";
import VisitingFormEdit from "./VisitingFormEdit";
import CustomMultiSelect from "../Generic/CustomMultiSelect";
import { DashboardContext } from "../../Context/DashboardContext";

import DataTable from "../Generic/DataTable";
import Pagination from "../Generic/Pagination";
import Button from "../Generic/Button";
import { DateRangeFilter, FilterPanel, FilterSearch } from "../Generic/FilterControls";
import FollowupModal from "../Generic/FollowupModal";
import { Eye, Edit, Trash2, MessageSquarePlus } from "lucide-react";
import { followupAccess } from "../../utils/roleArrays";
import notify from "../../utils/notify";
import confirmDialog from "../Generic/ConfirmDialog";
import usePagedLoad, { useLatestRequest } from "../../utils/usePagedLoad";

const VisitingTable = () => {
  const { user } = useAuth();
  const { counsellor, counsellorBranch } = useContext(DashboardContext);
  const [visitingData, setVisitingData] = useState([]);
  const [users, setUsers] = useState([]);
  const [branch, setBranch] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCounsellor, setSelectedCounsellor] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState([]);
  const [selectedStandard, setSelectedStandard] = useState([]);

  // Date range filter states
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Modal states
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [showFollowupModal, setShowFollowupModal] = useState(false);
  const [followupVisit, setFollowupVisit] = useState(null);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  // Only admin and follow-up users work with the follow-up flag: they see the
  // Flag column and flagged names in red. Other roles see plain names.
  const canSeeFollowUpFlag = user.role === "admin" || user.role === "followUp";

  const columns = [
    {
      header: "Sr. No.",
      render: (_, index) => (currentPage - 1) * itemsPerPage + index + 1,
    },
    ...(canSeeFollowUpFlag
      ? [
          {
            header: "Flag",
            render: (row) => (
              <input
                type="checkbox"
                checked={row.followUp || false}
                onChange={() => handleFollowUpChange(row.id, row.followUp)}
                className="w-5 h-5 cursor-pointer accent-primary"
              />
            ),
          },
        ]
      : []),
    {
      header: "Visit Date",
      render: (row) => new Date(row.createdAt).toLocaleDateString("en-GB"),
    },
    {
      header: "Visit Time",
      render: (row) => formatTimeTo12Hour(row.createdAt),
    },
    {
      header: "Student Name",
      render: (row) => {
        if (canSeeFollowUpFlag && row.followUp == true) {
          return (
            <span className="text-red-600 font-semibold">
              {row.studentName}
            </span>
          );
        }
        return row.studentName;
      },
      // accessor: "studentName",
    },
    {
      header: "Standard",
      accessor: "standard",
    },
    {
      header: "Med/Grp",
      accessor: "branch",
    },
    {
      header: "Student No.",
      accessor: "studentNo",
    },
    {
      header: "Parent No.",
      accessor: "parentsNo",
    },
    {
      header: "Demo",
      accessor: "demoGiven",
    },
    {
      header: "Reason",
      accessor: "reason",
    },

    ...(user.role === "admin" ||
    user.role === "followUp" ||
    user.role === "sub-admin"
      ? [
          {
            header: "Counsellor Name",
            render: (row) => row.User?.name,
          },
          {
            header: "Counsellor Branch",
            render: (row) => row.User?.counsellorBranch,
          },
        ]
      : []),

    {
      header: "Actions",
      render: (row) => (
        <div className="flex gap-2 justify-center flex-nowrap">
          <Button
            variant="info"
            startIcon={<Eye size={16} />}
            onClick={() => handleViewVisit(row)}
          >
            View
          </Button>

          {followupAccess.includes(user.role) && (
            <Button
              variant="warning"
              startIcon={<MessageSquarePlus size={16} />}
              onClick={() => {
                setFollowupVisit(row);
                setShowFollowupModal(true);
              }}
            >
              Follow Ups
            </Button>
          )}

          {user.role === "admin" && (
            <>
              <Button
                variant="success"
                startIcon={<Edit size={16} />}
                onClick={() => handleEditVisit(row)}
              >
                Edit
              </Button>

              <Button
                variant="danger"
                startIcon={<Trash2 size={16} />}
                onClick={() => handleDeleteVisit(row.id)}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500); // 500ms debounce delay

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch users data
  useEffect(() => {
    if (
      counsellor &&
      (user.role === "admin" ||
        user.role === "followUp" ||
        user.role === "sub-admin")
    ) {
      setUsers(counsellor);
      setBranch(counsellorBranch);
    }
  }, [user.role, counsellor, counsellorBranch]);

  // Fetch visiting data with pagination
  const nextRequest = useLatestRequest();
  const fetchVisitingData = () => {
    setLoading(true);
    const params = {
      page: currentPage,
      limit: itemsPerPage,
      search: debouncedSearchQuery,
      counsellor:
        selectedCounsellor && selectedCounsellor.length > 0
          ? selectedCounsellor.map((c) => c.value).join(",")
          : "",
      branch:
        selectedBranch && selectedBranch.length > 0
          ? selectedBranch.map((b) => b.value).join(",")
          : "",
      standard:
        selectedStandard && selectedStandard.length > 0
          ? selectedStandard.map((s) => s.value).join(",")
          : "",
      dateFrom: dateFrom,
      dateTo: dateTo,
    };

    const isLatest = nextRequest();
    api
      .get("/counsellor/getVisiting", { params })
      .then((response) => {
        if (!isLatest()) return;
        setVisitingData(response.data.data);
        setTotalCount(response.data.totalCount);
        setTotalPages(response.data.totalPages);
        setLoading(false);
      })
      .catch((error) => {
        if (!isLatest()) return;
        console.error("Error fetching data:", error);
        setError("Failed to load data");
        setLoading(false);
      });
  };

  // Load once per change (a filter change on a later page only goes back to page 1)
  usePagedLoad(fetchVisitingData, {
    page: currentPage,
    setPage: setCurrentPage,
    filters: [debouncedSearchQuery, selectedCounsellor, selectedBranch, selectedStandard, dateFrom, dateTo],
    extra: [user?.uuid, itemsPerPage],
  });


  const clearDateFilters = () => {
    setDateFrom("");
    setDateTo("");
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const formatTimeTo12Hour = (dateTimeString) => {
    const date = new Date(dateTimeString);
    return date.toLocaleTimeString("en-GB", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleViewVisit = (visit) => {
    setSelectedVisit(visit);
    setShowViewModal(true);
  };

  const handleEditVisit = (visit) => {
    setSelectedVisit(visit);
    setShowEditModal(true);
  };

  const handleCloseView = () => {
    setShowViewModal(false);
    setSelectedVisit(null);
  };

  const handleCloseEdit = () => {
    setShowEditModal(false);
    setSelectedVisit(null);
  };

  const handleUpdateSuccess = () => {
    fetchVisitingData(); // Refresh the table data
  };

  // Follow-up checkbox: tick/untick straight away, put it back if the save fails
  const handleFollowUpChange = async (visitId, currentFollowUp) => {
    const followUp = !currentFollowUp;
    const setRowFollowUp = (value) =>
      setVisitingData((prev) =>
        prev.map((visit) =>
          visit.id == visitId ? { ...visit, followUp: value } : visit,
        ),
      );
    setRowFollowUp(followUp);
    try {
      await api.put(`/counsellor/updateVisitingFollowUp/${visitId}`, {
        followUp,
      });
    } catch (error) {
      console.error("Error updating follow-up status:", error);
      setRowFollowUp(currentFollowUp);
      notify.error(error.response?.data?.message || "Failed to update follow-up status.");
    }
  };

  const handleDeleteVisit = async (visitId) => {
    const confirmDelete = await confirmDialog({ title: "Delete visit", variant: "danger", confirmText: "Delete", message: 
      "Are you sure you want to delete this visiting record?" });

    if (!confirmDelete) return;

    try {
      await api.delete(`/counsellor/deleteVisiting/${visitId}`);

      // Remove deleted row instantly from UI
      setVisitingData((prev) => prev.filter((visit) => visit.id !== visitId));

      // Optional: refresh table data
      fetchVisitingData();

      notify.success("Visiting record deleted successfully.");
    } catch (error) {
      console.error("Error deleting visiting record:", error);
      notify.error(error.response?.data?.message || "Failed to delete visiting record.");
    }
  };
  const handleExportExcel = async () => {
    try {
      const params = {
        search: debouncedSearchQuery,
        counsellor:
          selectedCounsellor && selectedCounsellor.length > 0
            ? selectedCounsellor.map((c) => c.value).join(",")
            : "",
        branch:
          selectedBranch && selectedBranch.length > 0
            ? selectedBranch.map((b) => b.value).join(",")
            : "",
        standard:
          selectedStandard && selectedStandard.length > 0
            ? selectedStandard.map((s) => s.value).join(",")
            : "",
        dateFrom: dateFrom,
        dateTo: dateTo,
      };

      const response = await api.get("/counsellor/exportVisitingExcel", {
        params,
        responseType: "blob", // IMPORTANT
      });

      // Create download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "visiting-data.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Excel export failed", error);
      notify.error("Could not export Excel. Please try again.");
    }
  };

  const isStaff = ["admin", "followUp", "sub-admin"].includes(user.role);

  return (
    <div className="p-2 container mx-auto">
      <h1 className="text-3xl text-center font-bold text-primary mb-6">
        Visiting Table
      </h1>

      {/* Filters Card */}
      <FilterPanel
        actions={
          <Button variant="success" onClick={handleExportExcel} className="w-full sm:w-auto">
            Export Excel
          </Button>
        }
      >
        <FilterSearch value={searchQuery} onChange={setSearchQuery} placeholder="Search by name..." />

        <CustomMultiSelect
          label="Standard"
          options={[
            { label: "9th+10th", value: "9th+10th" },
            { label: "10th", value: "10th" },
            { label: "11th+12th", value: "11th+12th" },
            { label: "12th", value: "12th" },
          ]}
          value={selectedStandard}
          onChange={setSelectedStandard}
          isRequired={false}
          placeholder="Select Standards"
        />

        {isStaff && (
          <CustomMultiSelect
            label="Counsellor"
            options={users}
            value={selectedCounsellor}
            onChange={setSelectedCounsellor}
            isRequired={false}
            placeholder="Select Counsellors"
          />
        )}

        {isStaff && (
          <CustomMultiSelect
            label="Branch"
            options={branch}
            value={selectedBranch}
            onChange={setSelectedBranch}
            isRequired={false}
            placeholder="Select Branch"
          />
        )}

        <DateRangeFilter
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
          onClear={clearDateFilters}
        />
      </FilterPanel>

      <DataTable
        columns={columns}
        data={visitingData}
        loading={loading}
        error={error}
        rowKey="id"
        emptyMessage="No visiting records found."
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalCount}
        itemsPerPage={itemsPerPage}
        onPageChange={handlePageChange}
        onItemsPerPageChange={handleItemsPerPageChange}
      />

      {/* View Modal */}
      {showViewModal && selectedVisit && (
        <VisitingFormView visitData={selectedVisit} onClose={handleCloseView} />
      )}

      {/* Edit Modal */}
      {showEditModal && selectedVisit && (
        <VisitingFormEdit
          visitData={selectedVisit}
          onClose={handleCloseEdit}
          onUpdate={handleUpdateSuccess}
        />
      )}

      {/* Follow Ups Modal */}
      {showFollowupModal && followupVisit && (
        <FollowupModal
          isOpen={showFollowupModal}
          onClose={() => setShowFollowupModal(false)}
          targetType="visiting"
          targetId={followupVisit.id}
          title={`Follow Ups — Visiting ${followupVisit.id}`}
        />
      )}
    </div>
  );
};

export default VisitingTable;
