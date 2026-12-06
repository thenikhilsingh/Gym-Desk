import { useEffect, useState } from "react";
import {
  Plus,
  Users,
  UserCheck,
  UserX,
  Clock3,
  Pencil,
  Trash2,
  Eye,
  Phone,
  MessageCircle,
  CalendarDays,
  IdCard,
  UserRound,
  Settings2,
  Search,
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

const getMemberPhoneLinks = (phone) => {
  const rawPhone = String(phone ?? "").trim();
  const callNumber = rawPhone.replace(/[^\d+]/g, "");
  let whatsappNumber = rawPhone.replace(/\D/g, "");

  if (whatsappNumber.startsWith("00")) {
    whatsappNumber = whatsappNumber.slice(2);
  }
  if (whatsappNumber.length === 10) {
    whatsappNumber = `91${whatsappNumber}`;
  } else if (whatsappNumber.length === 11 && whatsappNumber.startsWith("0")) {
    whatsappNumber = `91${whatsappNumber.slice(1)}`;
  }

  return {
    callNumber,
    whatsappNumber: whatsappNumber.length >= 7 ? whatsappNumber : "",
  };
};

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
  const [memberFilter, setMemberFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const closeModal = () => {
    setOpenMemberModal(false);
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

  const memberCardData = members.map((member) => {
    const latestMembership = getLatestMembership(member.id);
    const paymentSummary = latestMembership
      ? getMembershipPaymentSummary(
          latestMembership.total_amount,
          latestMembership.amount_paid,
        )
      : null;
    const isActiveMembership = isCurrentMembership(latestMembership);

    return {
      member,
      latestMembership,
      paymentSummary,
      isActiveMembership,
      isExpiredMembership:
        latestMembership &&
        !latestMembership.is_cancelled &&
        !isActiveMembership,
      hasAmountDue: paymentSummary?.dueAmount > 0,
    };
  });
  const memberCounts = {
    all: memberCardData.length,
    active: memberCardData.filter((card) => card.isActiveMembership).length,
    expired: memberCardData.filter((card) => card.isExpiredMembership).length,
    pending: memberCardData.filter((card) => card.hasAmountDue).length,
  };
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredMemberCards = memberCardData.filter((card) => {
    const matchesStatus =
      memberFilter === "active"
        ? card.isActiveMembership
        : memberFilter === "expired"
          ? card.isExpiredMembership
          : memberFilter === "pending"
            ? card.hasAmountDue
            : true;
    if (!matchesStatus || !normalizedSearch) return matchesStatus;

    const searchText = [
      `${card.member.first_name} ${card.member.last_name}`,
      card.member.phone,
      card.member.id,
      card.latestMembership?.planname,
    ]
      .filter((value) => value !== null && value !== undefined)
      .join(" ")
      .toLowerCase();

    return searchText.includes(normalizedSearch);
  });
  const statCardClass = (filter) =>
    `w-full min-w-0 rounded-xl bg-white p-2 text-center shadow transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:p-5 sm:text-left ${
      memberFilter === filter ? "ring-2 ring-blue-500" : ""
    }`;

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
      <div className="mb-6 grid grid-cols-4 gap-2 sm:gap-5">
        <button
          type="button"
          aria-pressed={memberFilter === "all"}
          onClick={() => setMemberFilter("all")}
          className={statCardClass("all")}
        >
          <Users
            size={28}
            className="mx-auto mb-2 h-5 w-5 text-blue-600 sm:mx-0 sm:mb-3 sm:h-7 sm:w-7"
          />
          <h2 className="text-xl font-bold sm:text-3xl">{memberCounts.all}</h2>
          <p className="text-[10px] leading-tight text-gray-500 sm:text-base">
            Total Members
          </p>
        </button>

        <button
          type="button"
          aria-pressed={memberFilter === "active"}
          onClick={() => setMemberFilter("active")}
          className={statCardClass("active")}
        >
          <UserCheck
            size={28}
            className="mx-auto mb-2 h-5 w-5 text-green-600 sm:mx-0 sm:mb-3 sm:h-7 sm:w-7"
          />
          <h2 className="text-xl font-bold sm:text-3xl">{memberCounts.active}</h2>
          <p className="text-[10px] leading-tight text-gray-500 sm:text-base">
            Active Members
          </p>
        </button>

        <button
          type="button"
          aria-pressed={memberFilter === "expired"}
          onClick={() => setMemberFilter("expired")}
          className={statCardClass("expired")}
        >
          <UserX
            size={28}
            className="mx-auto mb-2 h-5 w-5 text-red-600 sm:mx-0 sm:mb-3 sm:h-7 sm:w-7"
          />
          <h2 className="text-xl font-bold sm:text-3xl">{memberCounts.expired}</h2>
          <p className="text-[10px] leading-tight text-gray-500 sm:text-base">
            Expired Members
          </p>
        </button>

        <button
          type="button"
          aria-pressed={memberFilter === "pending"}
          onClick={() => setMemberFilter("pending")}
          className={statCardClass("pending")}
        >
          <Clock3
            size={28}
            className="mx-auto mb-2 h-5 w-5 text-yellow-600 sm:mx-0 sm:mb-3 sm:h-7 sm:w-7"
          />
          <h2 className="text-xl font-bold sm:text-3xl">{memberCounts.pending}</h2>
          <p className="text-[10px] leading-tight text-gray-500 sm:text-base">
            Pending Members
          </p>
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative block flex-1">
          <span className="sr-only">Search members</span>
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by name, phone, member ID, or plan"
            className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        {(memberFilter !== "all" || searchQuery.trim()) && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setMemberFilter("all");
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <X size={16} aria-hidden="true" />
            Clear search and filters
          </button>
        )}
      </div>

      {/* Member Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filteredMemberCards.length ? (
          filteredMemberCards.map(
            ({
              member,
              latestMembership,
              paymentSummary,
              isActiveMembership,
              isExpiredMembership,
              hasAmountDue,
            }) => {
            const fullName = `${member.first_name} ${member.last_name}`;
            const phoneLinks = getMemberPhoneLinks(member.phone);
            const cardColors = isExpiredMembership
              ? {
                  border: "border-red-200",
                  background: "bg-red-50",
                  accent: "border-red-500",
                  glow: "bg-red-500/10",
                  avatar: "bg-red-100 ring-red-100",
                  emphasisText: "text-red-700",
                }
              : hasAmountDue
                ? {
                    border: "border-yellow-200",
                    background: "bg-yellow-50",
                    accent: "border-yellow-500",
                    glow: "bg-yellow-500/10",
                    avatar: "bg-yellow-100 ring-yellow-100",
                    emphasisText: "text-yellow-700",
                  }
                : {
                    border: "border-gray-100",
                    background: "bg-white",
                    accent: "border-emerald-500",
                    glow: "bg-emerald-500/10",
                    avatar: "bg-emerald-50 ring-emerald-50",
                    emphasisText: "text-emerald-700",
                  };

            return (
              <article
                key={member.id}
                className={`relative isolate overflow-hidden rounded-3xl border ${cardColors.border} ${cardColors.background} shadow-sm`}
              >
                <div
                  className={`pointer-events-none absolute -right-10 -top-10 -z-10 h-32 w-32 rounded-full ${cardColors.glow}`}
                />
                <div className={`border-l-4 ${cardColors.accent} p-4 sm:p-5`}>
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div
                      className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full ring-4 sm:h-20 sm:w-20 lg:h-24 lg:w-24 ${cardColors.avatar}`}
                    >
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
                          className={cardColors.emphasisText}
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
                      <dd
                        className={`mt-1 break-words text-sm font-semibold sm:text-base ${cardColors.emphasisText}`}
                      >
                        {formatDate(member.join_date) || "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Plan
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {latestMembership?.planname || "No plan"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Plan expiry
                      </dt>
                      <dd
                        className={`mt-1 break-words text-sm font-semibold sm:text-base ${cardColors.emphasisText}`}
                      >
                        {formatDate(latestMembership?.end_date) || "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Payment status
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {paymentSummary?.paymentStatus || "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Amount due
                      </dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-red-700 sm:text-base">
                        {paymentSummary
                          ? `₹${paymentSummary.dueAmount}`
                          : "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-teal-800 sm:text-sm">
                        Amount paid
                      </dt>
                      <dd className="mt-1 break-words text-sm text-gray-900 sm:text-base">
                        {latestMembership
                          ? `₹${latestMembership.amount_paid}`
                          : "—"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 grid grid-cols-6 border-t border-gray-200 pt-3">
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
                    {phoneLinks.callNumber ? (
                      <a
                        aria-label={`Call ${fullName}`}
                        href={`tel:${phoneLinks.callNumber}`}
                        className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[9px] font-medium text-blue-700 transition hover:bg-blue-50 sm:px-1 sm:text-xs"
                      >
                        <Phone size={18} aria-hidden="true" />
                        Call
                      </a>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Call ${fullName}; no phone number available`}
                        disabled
                        title="Add a phone number to enable calling"
                        className="flex min-h-12 min-w-0 cursor-not-allowed flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[9px] font-medium text-gray-300 sm:px-1 sm:text-xs"
                      >
                        <Phone size={18} aria-hidden="true" />
                        Call
                      </button>
                    )}
                    {phoneLinks.whatsappNumber ? (
                      <a
                        aria-label={`Open WhatsApp chat with ${fullName}`}
                        href={`https://wa.me/${phoneLinks.whatsappNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="WhatsApp"
                        className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[9px] font-medium text-green-700 transition hover:bg-green-50 sm:px-1 sm:text-xs"
                      >
                        <MessageCircle size={18} aria-hidden="true" />
                        WA
                      </a>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Open WhatsApp chat with ${fullName}; no phone number available`}
                        disabled
                        title="Add a valid phone number to enable WhatsApp"
                        className="flex min-h-12 min-w-0 cursor-not-allowed flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[9px] font-medium text-gray-300 sm:px-1 sm:text-xs"
                      >
                        <MessageCircle size={18} aria-hidden="true" />
                        WA
                      </button>
                    )}
                    <button
                      aria-label={`${isActiveMembership ? "Renew plan for" : "Assign plan to"} ${fullName}`}
                      onClick={() => {
                        setIsEditMembership(false);
                        setSelectedMembership(null);
                        setSelectedMemberForMembership(member.id);
                        setOpenMembershipModal(true);
                      }}
                      className="flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[10px] font-medium text-emerald-700 transition hover:bg-emerald-50 sm:px-1 sm:text-xs"
                    >
                      <IdCard size={18} aria-hidden="true" />
                      {isActiveMembership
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
            );
          })
        ) : (
          <div className="col-span-full rounded-xl bg-white py-8 text-center font-medium text-gray-500">
            <p>
              {normalizedSearch
                ? `No ${
                    memberFilter === "all" ? "members" : `${memberFilter} members`
                  } match "${searchQuery.trim()}".`
                : memberFilter === "all"
                  ? "No members found"
                  : `No ${memberFilter} members found`}
            </p>
          </div>
        )}
      </div>
      <MemberModal
        openMemberModal={openMemberModal}
        closeModal={closeModal}
        isEdit={isEdit}
        selectedMember={selectedMember}
        getMembers={getMembers}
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
        initialMemberId={selectedMemberForMembership}
      />
      <CancelMembershipModal
        openCancelModal={openCancelMembershipModal}
        closeCancelModal={() => setOpenCancelMembershipModal(false)}
        getMemberships={getMemberships}
        selectedMembership={selectedMembership}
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
