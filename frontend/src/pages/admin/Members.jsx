import { useEffect, useState } from "react";
import {
  Plus,
  Users,
  UserCheck,
  UserX,
  Pencil,
  Trash2,
  Eye,
  Phone,
  CalendarDays,
  IdCard,
  UserRound,
  Settings2,
  X,
} from "lucide-react";
import MemberModal from "../../components/admin/MemberModal";
import useAxios from "../../hooks/useAxios";
import useFormatDate from "../../hooks/useFormatDate";
import DeleteMemberModal from "../../components/admin/DeleteMemberModal";
import ViewMemberModal from "../../components/admin/ViewMemberModal";
import Plans from "./Plans";
import MembershipsModal from "../../components/admin/MembershipsModal";
import CancelMembershipModal from "../../components/admin/CancelMembershipModal";
import { getMembershipPaymentSummary } from "../../utils/membershipPayments";

export default function Members() {
  const api = useAxios();
  const { formatDate } = useFormatDate();
  const [openMemberModal, setOpenMemberModal] = useState(false);
  const [openMembershipModal, setOpenMembershipModal] = useState(false);
  const [openCancelMembershipModal, setOpenCancelMembershipModal] =
    useState(false);
  const [openPlansModal, setOpenPlansModal] = useState(false);
  const [selectedMemberForMembership, setSelectedMemberForMembership] =
    useState(null);
  const [selectedMembership, setSelectedMembership] = useState(null);
  const [isEditMembership, setIsEditMembership] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [stats, setStats] = useState({
    totalActiveMembers: 0,
    totalExpiredMembers: 0,
  });
  const closeModal = () => {
    setOpenMemberModal(false);
  };

  const getMemberStats = async () => {
    try {
      const response = await api.get("/api/members/stats");

      if (response.status === 200) {
        setStats({
          totalActiveMembers: response.data.totalActiveMembers,
          totalExpiredMembers: response.data.totalExpiredMembers,
        });
      }
    } catch (error) {
      console.log(error);
    }
  };

  const [members, setMembers] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const getMemberships = async () => {
    try {
      const response = await api.get("/api/memberships");
      setMemberships(response.data.memberships);
    } catch (error) {
      console.error("Unable to load memberships on the members page.", error);
    }
  };

  const getMembers = async () => {
    try {
      const response = await api.get("/api/members");
      setMembers(response.data.allMembers);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getMembers();
    getMemberStats();
    getMemberships();
  }, []);

  const isCurrentMembership = (membership) => {
    if (!membership || membership.is_cancelled) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(membership.end_date);
    endDate.setHours(0, 0, 0, 0);
    return endDate >= today;
  };

  const getLatestMembership = (memberId) => {
    const memberMemberships = memberships
      .filter((membership) => membership.member_id === memberId)
      .sort(
        (first, second) =>
          new Date(second.start_date) - new Date(first.start_date),
      );
    return (
      memberMemberships.find(isCurrentMembership) || memberMemberships[0]
    );
  };

  const getLatestMembershipPaymentSummary = (memberId) => {
    const membership = getLatestMembership(memberId);
    return membership
      ? getMembershipPaymentSummary(
          membership.total_amount,
          membership.amount_paid,
        )
      : null;
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Members</h1>
          <p className="text-gray-500">Manage all gym members.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            onClick={() => setOpenPlansModal(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-3 text-gray-800 transition hover:bg-gray-50 sm:w-auto"
          >
            <Settings2 size={18} />
            Manage Plans
          </button>
          <button
            onClick={() => {
              setIsEdit(false);
              setSelectedMember(null);
              setOpenMemberModal(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800 sm:w-auto"
          >
            <Plus size={18} />
            Add Member
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-white rounded-xl shadow p-5">
          <Users size={28} className="text-blue-600 mb-3" />
          <h2 className="text-3xl font-bold">{members.length}</h2>
          <p className="text-gray-500">Total Members</p>
        </div>

        <div className="bg-white rounded-xl shadow p-5">
          <UserCheck size={28} className="text-green-600 mb-3" />
          <h2 className="text-3xl font-bold">{stats.totalActiveMembers}</h2>
          <p className="text-gray-500">Active Members</p>
        </div>

        <div className="bg-white rounded-xl shadow p-5">
          <UserX size={28} className="text-red-600 mb-3" />
          <h2 className="text-3xl font-bold">{stats.totalExpiredMembers}</h2>
          <p className="text-gray-500">Expired Members</p>
        </div>
      </div>

      {/* Member Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {members.length ? (
            members.map((member) => (
              <article
                key={member.id}
                className="relative isolate overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 -z-10 h-32 w-32 rounded-full bg-emerald-500/10" />
                <div className="border-l-4 border-emerald-500 p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 ring-4 ring-emerald-50 sm:h-20 sm:w-20 lg:h-24 lg:w-24">
                      {member.profile_image_url ? (
                        <img
                          src={member.profile_image_url}
                          alt={`${member.first_name} ${member.last_name}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserRound
                          size={36}
                          aria-hidden="true"
                          className="text-emerald-700"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-teal-800">
                            Name
                          </p>
                          <h2 className="break-words text-lg font-semibold text-gray-900 sm:text-xl">
                            {`${member.first_name} ${member.last_name}`}
                          </h2>
                        </div>
                        <button
                          aria-label={`Delete ${member.first_name} ${member.last_name}`}
                          onClick={() => {
                            setSelectedMember(member.id);
                            setOpenDeleteModal(true);
                          }}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-4">
                    <div className="min-w-0">
                      <dt className="flex flex-wrap items-center gap-1 text-xs font-semibold text-teal-800 sm:gap-1.5 sm:text-sm">
                        <IdCard size={16} aria-hidden="true" />
                        Member ID
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {member.id}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="flex flex-wrap items-center gap-1 text-xs font-semibold text-teal-800 sm:gap-1.5 sm:text-sm">
                        <Phone size={15} aria-hidden="true" />
                        Mobile
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {member.phone || "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Gender
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {member.gender || "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="flex flex-wrap items-center gap-1 text-xs font-semibold text-teal-800 sm:gap-1.5 sm:text-sm">
                        <CalendarDays size={15} aria-hidden="true" />
                        Join Date
                      </dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-emerald-700 sm:text-base">
                        {formatDate(member.join_date) || "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Plan
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {getLatestMembership(member.id)?.planname || "No plan"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Plan expiry
                      </dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-emerald-700 sm:text-base">
                        {formatDate(getLatestMembership(member.id)?.end_date) ||
                          "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Payment status
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {getLatestMembershipPaymentSummary(member.id)
                          ?.paymentStatus ||
                          "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Amount due
                      </dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-red-700 sm:text-base">
                        {getLatestMembershipPaymentSummary(member.id)
                          ? `₹${getLatestMembershipPaymentSummary(member.id).dueAmount}`
                          : "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Amount paid
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {getLatestMembership(member.id)
                          ? `₹${getLatestMembership(member.id).amount_paid}`
                          : "—"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 grid grid-cols-4 border-t border-gray-200 pt-3">
                    <button
                      aria-label={`Edit ${member.first_name} ${member.last_name}`}
                      onClick={() => {
                        setIsEdit(true);
                        setSelectedMember(member.id);
                        setOpenMemberModal(true);
                      }}
                      className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[10px] font-medium text-gray-600 transition hover:bg-emerald-50 hover:text-emerald-800 sm:px-1 sm:text-xs"
                    >
                      <Pencil size={18} aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      aria-label={`View details for ${member.first_name} ${member.last_name}`}
                      onClick={() => {
                        setSelectedMember(member.id);
                        setOpenViewModal(true);
                      }}
                      className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[10px] font-medium text-gray-600 transition hover:bg-emerald-50 hover:text-emerald-800 sm:px-1 sm:text-xs"
                    >
                      <Eye size={18} aria-hidden="true" />
                      View
                    </button>
                    <button
                      aria-label={`${isCurrentMembership(getLatestMembership(member.id)) ? "Renew plan for" : "Assign plan to"} ${member.first_name} ${member.last_name}`}
                      onClick={() => {
                        setIsEditMembership(false);
                        setSelectedMembership(null);
                        setSelectedMemberForMembership(member.id);
                        setOpenMembershipModal(true);
                      }}
                      className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[10px] font-medium text-emerald-700 transition hover:bg-emerald-50 sm:px-1 sm:text-xs"
                    >
                      <IdCard size={18} aria-hidden="true" />
                      {isCurrentMembership(getLatestMembership(member.id))
                        ? "Renew"
                        : "Assign"}
                    </button>
                    <button
                      aria-label={`Delete ${member.first_name} ${member.last_name}`}
                      onClick={() => {
                        setSelectedMember(member.id);
                        setOpenDeleteModal(true);
                      }}
                      className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[10px] font-medium text-red-600 transition hover:bg-red-50 sm:px-1 sm:text-xs"
                    >
                      <Trash2 size={18} aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p className="col-span-full rounded-xl bg-white py-8 text-center font-medium text-gray-500">
              No members found
            </p>
          )}
      </div>
      <MemberModal
        openMemberModal={openMemberModal}
        closeModal={closeModal}
        isEdit={isEdit}
        selectedMember={selectedMember}
        getMembers={getMembers}
        getMemberStats={getMemberStats}
        getMemberships={getMemberships}
      />
      <MembershipsModal
        openMembershipModal={openMembershipModal}
        closeModal={() => {
          setOpenMembershipModal(false);
          setIsEditMembership(false);
          setSelectedMembership(null);
        }}
        isEdit={isEditMembership}
        getMemberships={getMemberships}
        selectedMembership={selectedMembership}
        getMembershipStats={getMemberStats}
        initialMemberId={selectedMemberForMembership}
      />
      <CancelMembershipModal
        openCancelModal={openCancelMembershipModal}
        closeCancelModal={() => setOpenCancelMembershipModal(false)}
        getMemberships={getMemberships}
        selectedMembership={selectedMembership}
        getMembershipStats={getMemberStats}
      />
      <ViewMemberModal
        openViewModal={openViewModal}
        closeModal={() => setOpenViewModal(false)}
        selectedMember={selectedMember}
        memberships={memberships.filter(
          (membership) => membership.member_id === selectedMember,
        )}
        onAddMembership={() => {
          setSelectedMemberForMembership(selectedMember);
          setIsEditMembership(false);
          setSelectedMembership(null);
          setOpenViewModal(false);
          setOpenMembershipModal(true);
        }}
        onEditMembership={(membershipId) => {
          setSelectedMemberForMembership(selectedMember);
          setIsEditMembership(true);
          setSelectedMembership(membershipId);
          setOpenViewModal(false);
          setOpenMembershipModal(true);
        }}
        onCancelMembership={(membershipId) => {
          setSelectedMembership(membershipId);
          setOpenViewModal(false);
          setOpenCancelMembershipModal(true);
        }}
      />
      <DeleteMemberModal
        openDeleteModal={openDeleteModal}
        closeModal={() => setOpenDeleteModal(false)}
        selectedMember={selectedMember}
        getMembers={getMembers}
        getMemberStats={getMemberStats}
        getMemberships={getMemberships}
      />
      {openPlansModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-2 sm:p-5">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-plans-title"
            className="flex max-h-[96vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-gray-100 shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-3 sm:px-6">
              <h2 id="manage-plans-title" className="text-lg font-semibold">
                Manage Membership Plans
              </h2>
              <button
                type="button"
                onClick={() => setOpenPlansModal(false)}
                aria-label="Close plan management"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              >
                <X size={22} />
              </button>
            </div>
            <div className="overflow-y-auto">
              <Plans embedded />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
