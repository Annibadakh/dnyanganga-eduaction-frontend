import React, { useEffect, useState, Fragment } from "react";
import api from "../../Api";
import { Dialog, Transition } from "@headlessui/react";
import EditTransactionModal from "./EditTransactionModal";
import Pagination from "../Generic/Pagination";
import Button from "../Generic/Button";
import DataTable from "../Generic/DataTable";
import confirmDialog from "../Generic/ConfirmDialog";
import CustomSelect from "../Generic/CustomSelect";
import { DateRangeFilter, FilterPanel, FilterSelect } from "../Generic/FilterControls";
import { REMARK_FILTER_OPTIONS, STATUS_OPTIONS } from "./collectionOptions";
import { useToast } from "../../useToast";
import { Pencil, Trash2 } from "lucide-react";
import { fileUrl } from "../../utils/fileUrl";

const AdminCollection = () => {
  const { successToast, errorToast, infoToast } = useToast();

  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({
    totalAmount: 0,
    pendingAmount: 0,
    approvedAmount: 0,
    rejectedAmount: 0,
  });

  // Filter states
  const [selectedUser, setSelectedUser] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [remarkFilter, setRemarkFilter] = useState("");

  // Proof modal state
  const [showProofModal, setShowProofModal] = useState(false);
  const [selectedProofUrl, setSelectedProofUrl] = useState("");

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/admin/getUser");
      setUsers(res.data.data || []);
    } catch (err) {
      console.error("Error fetching users", err);
    }
  };

  const fetchTransactions = async (page = 1, limitOverride) => {
    try {
      const limit = limitOverride || itemsPerPage;
      const params = {
        page,
        limit,
        counsellor: selectedUser || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        status: statusFilter || undefined,
        remark: remarkFilter || undefined,
      };

      const res = await api.get(`/counsellor/collection/AllTransactions`, {
        params,
      });
      setTransactions(res.data.transactions || []);
      setCurrentPage(res.data.currentPage);
      setTotalPages(res.data.totalPages);
      setTotalCount(res.data.totalCount);
      setStats(
        res.data.stats || {
          totalAmount: 0,
          pendingAmount: 0,
          approvedAmount: 0,
          rejectedAmount: 0,
        },
      );
    } catch (err) {
      console.error("Error fetching transactions", err);
    }
  };

  const handlePageChange = (newPage) => {
    fetchTransactions(newPage);
  };

  const handleItemsPerPageChange = (newLimit) => {
    setItemsPerPage(newLimit);
    fetchTransactions(1, newLimit);
  };

  const handleSelectUser = (uuid) => {
    setSelectedUser(uuid);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSelectedUser("");
    setStartDate("");
    setEndDate("");
    setStatusFilter("");
    setRemarkFilter("");
    setCurrentPage(1);
  };

  useEffect(() => {
    fetchUsers();
    fetchTransactions(1);
  }, []);

  // When filters change, reset to page 1 and refetch
  useEffect(() => {
    if (users.length > 0) fetchTransactions(1);
  }, [selectedUser, startDate, endDate, statusFilter, remarkFilter]);

  const handleViewProof = (url) => {
    if (url) {
      setSelectedProofUrl(fileUrl(url));
      setShowProofModal(true);
    } else {
      infoToast("No proof image available.");
    }
  };

  const handleEditTransaction = (txn) => {
    setSelectedTransaction(txn);
    setShowEditModal(true);
  };

  const handleEditSuccess = () => {
    fetchTransactions(currentPage);
  };

  const changeStatus = async (id, status) => {
    try {
      const res = await api.put(`/counsellor/collection/verifyPayment/${id}`, {
        status,
      });
      successToast(res.data.message);
      fetchTransactions(currentPage);
    } catch (err) {
      console.error("Error changing status", err);
      errorToast("Error changing status");
    }
  };

  const handleDelete = async (txn) => {
    const ok = await confirmDialog({
      title: "Delete transaction?",
      message: `₹${Number(txn.amountPaid).toLocaleString("en-IN")} from ${txn.User?.name || "this counsellor"} will be deleted. This cannot be undone.`,
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    const id = txn.id;
    try {
      await api.delete(`/counsellor/collection/deleteTransaction/${id}`);
      successToast("Transaction deleted successfully");
      fetchTransactions(currentPage);
    } catch (error) {
      console.error("Error deleting transaction:", error);
      errorToast("Error deleting transaction");
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = {
        counsellor: selectedUser,
        startDate,
        endDate,
        status: statusFilter,
        remark: remarkFilter,
      };

      const response = await api.get(
        "/counsellor/collection/exportTransactionsExcel",
        {
          params,
          responseType: "blob",
        },
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "transaction-history.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Export failed", error);
      errorToast("Could not export Excel. Please try again.");
    }
  };

  const askReject = async (txn) => {
    const ok = await confirmDialog({
      title: "Reject this collection?",
      message: `₹${Number(txn.amountPaid).toLocaleString("en-IN")} from ${txn.User?.name || "this counsellor"} will be marked as rejected.`,
      confirmText: "Reject",
      variant: "danger",
    });
    if (ok) changeStatus(txn.id, "rejected");
  };

  const columns = [
    { header: "Sr. No.", render: (_, idx) => (currentPage - 1) * itemsPerPage + idx + 1 },
    { header: "Date", render: (txn) => new Date(txn.paymentDate).toLocaleDateString("en-GB") },
    { header: "Counsellor Name", render: (txn) => txn.User?.name },
    { header: "Amount Paid", render: (txn) => `₹${Number(txn.amountPaid).toLocaleString("en-IN")}` },
    { header: "Remark", accessor: "remark" },
    {
      header: "Proof",
      render: (txn) =>
        txn.proofUrl ? (
          <button type="button" onClick={() => handleViewProof(txn.proofUrl)} className="text-blue-500 underline">
            View Proof
          </button>
        ) : (
          "No Proof"
        ),
    },
    {
      header: "Status",
      render: (txn) =>
        txn.verifyStatus === "verified" ? (
          <span className="text-green-600 font-semibold">Approved</span>
        ) : txn.verifyStatus === "rejected" ? (
          <span className="text-red-600 font-semibold">Rejected</span>
        ) : (
          <div className="flex justify-center gap-2">
            <Button variant="success" className="px-2 py-1 text-xs" onClick={() => changeStatus(txn.id, "verified")}>
              Approve
            </Button>
            <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => askReject(txn)}>
              Reject
            </Button>
          </div>
        ),
    },
    {
      header: "Actions",
      render: (txn) => (
        <div className="flex justify-center gap-2">
          <Button
            variant="info"
            className="px-3 py-1 text-xs"
            startIcon={<Pencil className="w-3 h-3" />}
            onClick={() => handleEditTransaction(txn)}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            className="px-3 py-1 text-xs"
            startIcon={<Trash2 className="w-3 h-3" />}
            onClick={() => handleDelete(txn)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const counsellorOptions = users.map((u) => ({ value: u.uuid, label: u.name }));

  return (
    <div className="p-4 container mx-auto">
      <h1 className="text-3xl font-bold text-center text-primary mb-6">
        Collection Management
      </h1>

      {/* Filters Section */}
      <FilterPanel
        columns={4}
        actions={
          <>
            <Button variant="outline" onClick={clearFilters} className="w-full sm:w-auto">
              Clear Filters
            </Button>
            <Button variant="success" onClick={handleExportExcel} className="w-full sm:w-auto">
              Export Excel
            </Button>
          </>
        }
      >
        <CustomSelect
          label="Counsellor"
          placeholder="All Counsellors"
          isRequired={false}
          options={counsellorOptions}
          value={counsellorOptions.find((o) => o.value === selectedUser) || null}
          onChange={(opt) => handleSelectUser(opt?.value || "")}
        />
        <DateRangeFilter from={startDate} to={endDate} onFromChange={setStartDate} onToChange={setEndDate} />
        <FilterSelect
          label="Status"
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder="All Status"
          options={STATUS_OPTIONS}
        />
        <FilterSelect
          label="Remark"
          value={remarkFilter}
          onChange={setRemarkFilter}
          placeholder="All Remarks"
          options={REMARK_FILTER_OPTIONS}
        />
      </FilterPanel>

      {/* Statistics Section */}
      <div className="bg-white p-4 md:p-6 shadow-custom mb-6">
        <h2 className="text-xl font-semibold text-secondary mb-4">
          Statistics
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Amount */}
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">
                  Total Amount
                </p>
                <p className="text-2xl font-bold">
                  ₹
                  {stats.totalAmount.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-full">
                <svg
                  className="w-6 h-6"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Pending Amount */}
          <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-100 text-sm font-medium">
                  Pending Amount
                </p>
                <p className="text-2xl font-bold">
                  ₹
                  {stats.pendingAmount.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-full">
                <svg
                  className="w-6 h-6"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Approved Amount */}
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm font-medium">
                  Approved Amount
                </p>
                <p className="text-2xl font-bold">
                  ₹
                  {stats.approvedAmount.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-full">
                <svg
                  className="w-6 h-6"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Rejected Amount */}
          <div className="bg-gradient-to-r from-red-500 to-red-600 text-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-100 text-sm font-medium">
                  Rejected Amount
                </p>
                <p className="text-2xl font-bold">
                  ₹
                  {stats.rejectedAmount.toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-full">
                <svg
                  className="w-6 h-6"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      {transactions.length > 0 ? (
        <div className="bg-white p-4 md:p-6 shadow-custom mb-6">
          <h2 className="text-xl font-semibold text-secondary mb-4">
            Transaction History ({totalCount} records)
          </h2>
          <DataTable columns={columns} data={transactions} wrapperClassName="" />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </div>
      ) : (
        <div className="bg-white p-4 md:p-6 shadow-custom mb-6 text-center">
          <p className="text-gray-600">
            No transactions found matching the selected filters!
          </p>
        </div>
      )}

      {/* Proof Modal */}
      <Transition appear show={showProofModal} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-50"
          onClose={() => setShowProofModal(false)}
        >
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black bg-opacity-50" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex items-center justify-center min-h-full p-2 text-center">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-2xl transform overflow-hidden rounded-xl bg-white md:p-6 p-2 text-left align-middle shadow-xl transition-all">
                  <Dialog.Title
                    as="h3"
                    className="text-lg font-medium leading-6 text-gray-900"
                  >
                    Payment Proof
                  </Dialog.Title>
                  <div className="mt-4">
                    <img
                      src={selectedProofUrl}
                      alt="Proof"
                      className="max-h-[500px] w-full object-contain rounded border"
                    />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      className="inline-flex justify-center rounded-md border border-transparent bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
                      onClick={() => setShowProofModal(false)}
                    >
                      Close
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* Edit Transaction Modal */}
      <EditTransactionModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        transaction={selectedTransaction}
        onSuccess={handleEditSuccess}
      />
    </div>
  );
};

export default AdminCollection;
