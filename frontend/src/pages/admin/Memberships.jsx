import { useState } from "react";
import {
  Plus,
  CreditCard,
  BadgeCheck,
  Clock3,
  IndianRupee,
  Pencil,
  Ban,
} from "lucide-react";
import MembershipsModal from "../../components/admin/MembershipsModal";
import CancelMembershipModal from "../../components/admin/CancelMembershipModal";
import useAxios from "../../hooks/useAxios";
import { useEffect } from "react";
import useFormateDate from "../../hooks/useFormatDate";
import TableViewToggle from "../../components/admin/TableViewToggle";
import useTableView from "../../hooks/useTableView";

export default function Memberships() {
  const api = useAxios();
  const { formatDate } = useFormateDate();
  const [view, setView] = useTableView("memberships-list-view");
  const [memberships, setMemberships] = useState([]);

  const [openMembershipModal, setOpenMembershipModal] = useState(false);
  const [openCancelModal, setOpenCancelModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedMembership, setSelectedMembership] = useState(null);
  const [stats, setStats] = useState({
    totalActiveMemberships: 0,
    totalExpiredMemberships: 0,
    totalRevenue: 0,
  });

  const getMembershipStats = async () => {
    try {
      const response = await api.get("/api/memberships/stats");

      if (response.status === 200) {
        setStats({
          totalActiveMemberships: response.data.totalActiveMemberships,
          totalExpiredMemberships: response.data.totalExpiredMemberships,
          totalRevenue: response.data.totalRevenue,
        });
      }
    } catch (error) {
      console.log(error);
    }
  };

  const closeModal = () => {
    setOpenMembershipModal(false);
  };

  const closeCancelModal = () => {
    setOpenCancelModal(false);
  };

  const getMemberships = async () => {
    try {
      const response = await api.get("/api/memberships");
      if (response.status === 200) {
        setMemberships(response.data.memberships);
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getMemberships();
    getMembershipStats();
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Memberships</h1>
          <p className="text-gray-500">Manage all gym memberships.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <TableViewToggle view={view} onChange={setView} />
          <button
            onClick={() => {
              setIsEdit(false);
              setOpenMembershipModal(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800 sm:w-auto"
          >
            <Plus size={18} />
            Add Membership
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
        <StatCard
          icon={<CreditCard size={28} className="text-blue-600" />}
          value={memberships.length}
          title="Total Memberships"
        />

        <StatCard
          icon={<BadgeCheck size={28} className="text-green-600" />}
          value={stats.totalActiveMemberships}
          title="Active"
        />

        <StatCard
          icon={<Clock3 size={28} className="text-red-600" />}
          value={stats.totalExpiredMemberships}
          title="Expired"
        />

        <StatCard
          icon={<IndianRupee size={28} className="text-yellow-600" />}
          value={`₹${stats.totalRevenue}`}
          title="Revenue"
        />
      </div>

      {/* Table */}
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {memberships.length ? (
            memberships.map((membership) => (
              <article
                key={membership.id}
                className="rounded-xl border border-gray-100 bg-white p-5 shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {`${membership.memberfirstname} ${membership.memberlastname}`}
                    </h2>
                    <p className="text-sm text-gray-500">{membership.planname}</p>
                  </div>
                  <StatusBadge
                    isCancelled={membership.is_cancelled}
                    endDate={membership.end_date}
                  />
                </div>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Start Date</dt>
                    <dd className="text-right">{formatDate(membership.start_date)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">End Date</dt>
                    <dd className="text-right">{formatDate(membership.end_date)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Amount</dt>
                    <dd className="font-medium">₹{membership.amount_paid}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Payment</dt>
                    <dd><PaymentBadge status={membership.payment_status} /></dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Notes</dt>
                    <dd className="max-w-[65%] text-right text-gray-600">
                      {membership.notes || "—"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5 flex justify-end gap-3 border-t pt-4">
                  <button
                    aria-label={`Edit membership for ${membership.memberfirstname} ${membership.memberlastname}`}
                    onClick={() => {
                      setIsEdit(true);
                      setSelectedMembership(membership.id);
                      setOpenMembershipModal(true);
                    }}
                    className="text-blue-600 hover:text-blue-800 transition"
                  >
                    <Pencil size={18} />
                  </button>
                  {!membership.is_cancelled && (
                    <button
                      aria-label={`Cancel membership for ${membership.memberfirstname} ${membership.memberlastname}`}
                      onClick={() => {
                        setSelectedMembership(membership.id);
                        setOpenCancelModal(true);
                      }}
                      className="text-red-600 hover:text-red-800 transition"
                    >
                      <Ban size={18} />
                    </button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p className="col-span-full rounded-xl bg-white py-8 text-center font-medium text-gray-500">
              No memberships found
            </p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr className="text-left">
                <th className="p-4">Member</th>
                <th className="p-4">Plan</th>
                <th className="p-4">Start Date</th>
                <th className="p-4">End Date</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4">Notes</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>

            <tbody>
              {!memberships?.length ? (
                <tr>
                  <td
                    colSpan={9}
                    className="text-center py-8 text-gray-500 font-medium"
                  >
                    No memberships found
                  </td>
                </tr>
              ) : (
                memberships.map((membership) => (
                  <tr key={membership.id} className="border-b hover:bg-gray-50">
                    <td className="p-4 font-medium">{`${membership.memberfirstname} ${membership.memberlastname}`}</td>
                    <td className="p-4">{membership.planname}</td>
                    <td className="p-4">{formatDate(membership.start_date)}</td>
                    <td className="p-4">{formatDate(membership.end_date)}</td>
                    <td className="p-4 font-medium">
                      ₹{membership.amount_paid}
                    </td>
                    <td className="p-4">
                      <PaymentBadge status={membership.payment_status} />
                    </td>
                    <td className="p-4">
                      <StatusBadge
                        isCancelled={membership.is_cancelled}
                        endDate={membership.end_date}
                      />
                    </td>
                    <td className="p-4">
                      <span
                        title={membership.notes}
                        className="block max-w-45 truncate text-gray-600"
                      >
                        {membership.notes}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex justify-center gap-3">
                        <button
                          aria-label={`Edit membership for ${membership.memberfirstname} ${membership.memberlastname}`}
                          onClick={() => {
                            setIsEdit(true);
                            setSelectedMembership(membership.id);
                            setOpenMembershipModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-800 transition"
                        >
                          <Pencil size={18} />
                        </button>

                        {!membership.is_cancelled && (
                          <button
                            aria-label={`Cancel membership for ${membership.memberfirstname} ${membership.memberlastname}`}
                            onClick={() => {
                              setSelectedMembership(membership.id);
                              setOpenCancelModal(true);
                            }}
                            className="text-red-600 hover:text-red-800 transition"
                          >
                            <Ban size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </div>
      )}
      <MembershipsModal
        openMembershipModal={openMembershipModal}
        closeModal={closeModal}
        isEdit={isEdit}
        getMemberships={getMemberships}
        selectedMembership={selectedMembership}
        getMembershipStats={getMembershipStats}
      />
      <CancelMembershipModal
        openCancelModal={openCancelModal}
        closeCancelModal={closeCancelModal}
        getMemberships={getMemberships}
        selectedMembership={selectedMembership}
        getMembershipStats={getMembershipStats}
      />
    </div>
  );
}

function StatCard({ icon, value, title }) {
  return (
    <div className="bg-white rounded-xl shadow p-5">
      <div className="mb-3">{icon}</div>

      <h2 className="text-3xl font-bold">{value}</h2>

      <p className="text-gray-500">{title}</p>
    </div>
  );
}

function PaymentBadge({ status }) {
  let classes = "";

  switch (status) {
    case "Paid":
      classes = "bg-green-100 text-green-700";
      break;

    case "Pending":
      classes = "bg-red-100 text-red-700";
      break;

    case "Partial":
      classes = "bg-yellow-100 text-yellow-700";
      break;

    default:
      classes = "bg-gray-100 text-gray-700";
  }

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${classes}`}>
      {status}
    </span>
  );
}

function StatusBadge({ isCancelled, endDate }) {
  let status = "";
  let classes = "";

  if (isCancelled) {
    status = "Cancelled";
    classes = "bg-red-500 text-white";
  } else if (new Date() > new Date(endDate)) {
    status = "Expired";
    classes = "bg-purple-400 text-white";
  } else {
    status = "Active";
    classes = "bg-green-100 text-green-700";
  }

  return (
    <span
      className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${classes}`}
    >
      {status}
    </span>
  );
}
